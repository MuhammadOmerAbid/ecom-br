import { resend, FROM_EMAIL } from '@/lib/resend';
import { prisma } from '@/lib/prisma';
import { OrderConfirmationEmail } from '@/emails/OrderConfirmation';
import { ShippingUpdateEmail } from '@/emails/ShippingUpdate';
import { LowStockAlertEmail } from '@/emails/LowStockAlert';
import { createElement } from 'react';

export const notificationService = {
  async sendOrderConfirmation(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { variant: { include: { product: { include: { images: true } } } } } },
        shippingAddress: true,
        user: true,
      },
    });
    if (!order) return;

    const to = order.user?.email ?? order.guestEmail;
    if (!to) return;

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `Order Confirmed — #${order.id.slice(-8).toUpperCase()}`,
      react: createElement(OrderConfirmationEmail, {
        order: {
          id: order.id,
          total: Number(order.total),
          items: order.items.map((i) => ({
            quantity: i.quantity,
            unitPrice: Number(i.unitPrice),
            variant: {
              sku: i.variant.sku,
              product: {
                name: i.variant.product.name,
                images: i.variant.product.images,
              },
            },
          })),
          shippingAddress: {
            line1: order.shippingAddress.line1,
            city: order.shippingAddress.city,
            state: order.shippingAddress.state,
            postalCode: order.shippingAddress.postalCode,
          },
        },
      }),
    });
  },

  async sendShippingUpdate(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: true, shippingAddress: true },
    });
    if (!order) return;

    const to = order.user?.email ?? order.guestEmail;
    if (!to) return;

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `Your order has shipped — #${order.id.slice(-8).toUpperCase()}`,
      react: createElement(ShippingUpdateEmail, { order }),
    });
  },

  async sendLowStockAlert(variantIds: string[]) {
    const adminEmails = await prisma.user
      .findMany({ where: { role: 'ADMIN' }, select: { email: true } })
      .then((users) => users.map((u) => u.email));

    if (adminEmails.length === 0) return;

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { inventory: true, product: { select: { name: true } } },
    });

    await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmails,
      subject: `Low Stock Alert — ${variants.length} item(s) need restocking`,
      react: createElement(LowStockAlertEmail, { variants }),
    });
  },
};
