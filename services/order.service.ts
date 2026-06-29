import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';
import { inventoryService } from './inventory.service';
import { notificationService } from './notification.service';
import type { OrderStatus } from '@prisma/client';

const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export const orderService = {
  async createFromCart(
    cartId: string,
    stripePaymentId: string,
    shippingAddressId: string,
    userId?: string,
    guestEmail?: string,
    discountCode?: string,
    discountAmount?: number
  ) {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: { include: { variant: true } } },
    });
    if (!cart || cart.items.length === 0) throw new Error('Cart is empty or not found');

    const subtotal = cart.items.reduce(
      (sum, item) => sum + Number(item.variant.price) * item.quantity,
      0
    );
    const total = subtotal - (discountAmount ?? 0);

    return prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId,
          guestEmail,
          stripePaymentId,
          shippingAddressId,
          subtotal,
          total,
          discountCode,
          discountAmount,
          items: {
            create: cart.items.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.variant.price,
            })),
          },
        },
        include: { items: true },
      });

      // Decrement stock — will throw if any item is out of stock
      await inventoryService.decrementStock(
        cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        order.id,
        userId ?? 'guest'
      );

      // Delete the cart
      await tx.cart.delete({ where: { id: cartId } });

      return order;
    });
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

    // Refund via Stripe if paid
    if (order.stripePaymentId) {
      await stripe.refunds.create({
        payment_intent: order.stripePaymentId,
        reason: 'requested_by_customer',
      });
    }

    // Reinstate stock
    await inventoryService.reinstateStock(
      order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      orderId,
      userId
    );

    return prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    });
  },

  async refundOrder(orderId: string, amount?: number) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order?.stripePaymentId) throw new Error('No payment found for this order');

    const refundData: Parameters<typeof stripe.refunds.create>[0] = {
      payment_intent: order.stripePaymentId,
    };
    if (amount) {
      refundData.amount = Math.round(amount * 100); // Stripe uses cents
    }

    await stripe.refunds.create(refundData);

    return prisma.order.update({
      where: { id: orderId },
      data: { status: 'REFUNDED' },
    });
  },
};
