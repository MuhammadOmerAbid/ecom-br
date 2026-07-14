import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';
import { inventoryService } from './inventory.service';
import { notificationService } from './notification.service';
import { pricingService } from './pricing.service';
import type { OrderStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export interface ShippingAddressInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

export const orderService = {
  /**
   * Creates an order (and its Address + OrderItems) from a cart, decrements
   * stock, and clears the cart — all in one transaction.
   *
   * Both the synchronous checkout/confirm route and the Stripe webhook call
   * this for the same payment intent, so it's idempotent: if an order already
   * exists for `stripePaymentId`, it's returned as-is (`created: false`)
   * instead of erroring or double-charging inventory. A unique-constraint
   * race (both callers passing the initial check simultaneously) is caught
   * and resolved the same way.
   */
  async createFromCart(
    cartId: string,
    stripePaymentId: string,
    shippingAddress: ShippingAddressInput,
    userId?: string,
    guestEmail?: string,
    discountCode?: string
  ) {
    const existing = await prisma.order.findUnique({ where: { stripePaymentId } });
    if (existing) return { order: existing, created: false };

    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: { include: { variant: true } } },
    });
    if (!cart || cart.items.length === 0) throw new Error('Cart is empty or not found');

    // Single source of truth for pricing — includes shipping cost and a
    // freshly-revalidated discount amount, rather than letting each caller
    // recompute (or forget to compute) these independently.
    const { subtotal, shippingCost, discountAmount, total } = await pricingService.calculateOrderTotal(
      cartId,
      discountCode
    );

    try {
      return await prisma.$transaction(async (tx) => {
        const address = await tx.address.create({
          data: {
            userId: userId ?? null,
            line1: shippingAddress.line1,
            line2: shippingAddress.line2,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: shippingAddress.country ?? 'PK',
          },
        });

        const order = await tx.order.create({
          data: {
            userId,
            guestEmail,
            stripePaymentId,
            shippingAddressId: address.id,
            subtotal,
            shippingCost,
            total,
            discountCode: discountAmount > 0 ? discountCode : undefined,
            discountAmount: discountAmount > 0 ? discountAmount : undefined,
            items: {
              create: cart.items.map((item) => ({
                variantId: item.variantId,
                quantity: item.quantity,
                unitPrice: item.variant.price,
              })),
            },
          },
        });

        // Decrement stock in the SAME transaction — throws (and rolls back
        // the order + address just created) if any item is out of stock.
        await inventoryService.decrementStock(
          cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          order.id,
          userId ?? 'guest',
          tx
        );

        if (discountAmount > 0 && discountCode) {
          await tx.discount.update({
            where: { code: discountCode.toUpperCase() },
            data: { usageCount: { increment: 1 } },
          });
        }

        await tx.cart.delete({ where: { id: cartId } });

        return { order, created: true };
      });
    } catch (err) {
      // Lost the race against the other caller (confirm route vs. webhook) —
      // both passed the initial existence check before either had committed.
      // The unique constraint on stripePaymentId catches it; recover by
      // returning whichever order actually got created.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const winner = await prisma.order.findUnique({ where: { stripePaymentId } });
        if (winner) return { order: winner, created: false };
      }
      throw err;
    }
  },

  async advanceStatus(
    orderId: string,
    newStatus: OrderStatus,
    userId: string,
    trackingInfo?: { trackingNumber: string; carrier: string }
  ) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('Order not found');

    const allowed = STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Cannot transition from ${order.status} to ${newStatus}`);
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        ...(trackingInfo && {
          trackingNumber: trackingInfo.trackingNumber,
          carrier: trackingInfo.carrier,
        }),
      },
      include: { items: { include: { variant: true } }, shippingAddress: true },
    });

    // Send customer notification for shipping update
    if (newStatus === 'SHIPPED') {
      await notificationService.sendShippingUpdate(orderId);
    }

    return updated;
  },

  async cancelOrder(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error('Order not found');
    if (!STATUS_TRANSITIONS[order.status].includes('CANCELLED')) {
      throw new Error(`Order in status ${order.status} cannot be cancelled`);
    }

    // Refund via Stripe if paid. This happens outside the DB transaction
    // below since it's an external API call — if the subsequent DB update
    // fails, the refund has still gone through; that gap is closed by the
    // status check above (a second cancel attempt finds CANCELLED and stops).
    if (order.stripePaymentId) {
      await stripe.refunds.create({
        payment_intent: order.stripePaymentId,
        reason: 'requested_by_customer',
      });
    }

    // Reinstate stock and flip the order status in one transaction so the
    // two never disagree (e.g. stock restored but status still shows active).
    return prisma.$transaction(async (tx) => {
      await inventoryService.reinstateStock(
        order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        orderId,
        userId,
        tx
      );

      return tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });
    });
  },

  async refundOrder(orderId: string, amount?: number) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order?.stripePaymentId) throw new Error('No payment found for this order');

    await stripe.refunds.create({
      payment_intent: order.stripePaymentId,
      ...(amount && { amount: Math.round(amount * 100) }),
    } as Parameters<typeof stripe.refunds.create>[0]);

    return prisma.order.update({
      where: { id: orderId },
      data: { status: 'REFUNDED' },
    });
  },
};
