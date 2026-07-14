import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { orderService } from '@/services/order.service';
import { notificationService } from '@/services/notification.service';
import { auth } from '@/lib/auth';
import { z } from 'zod';

const schema = z.object({
  paymentIntentId: z.string(),
  shippingAddress: z.object({
    name: z.string().optional(),
    line1: z.string(),
    line2: z.string().optional(),
    city: z.string(),
    state: z.string(),
    postalCode: z.string(),
    country: z.string().default('PK'),
  }),
  guestEmail: z.string().email().optional(),
  discountCode: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 });

  const session = await auth();
  const intent = await stripe.paymentIntents.retrieve(parsed.data.paymentIntentId);

  if (intent.status !== 'succeeded') {
    return NextResponse.json({ error: 'Payment not confirmed' }, { status: 402 });
  }

  const { cartId } = intent.metadata;
  const { name: _name, ...shippingAddress } = parsed.data.shippingAddress;

  // Idempotent — if the Stripe webhook already created this order (it can
  // race with this request), createFromCart returns the existing order
  // instead of erroring or creating a duplicate.
  const { order, created } = await orderService.createFromCart(
    cartId,
    intent.id,
    shippingAddress,
    session?.user?.id,
    parsed.data.guestEmail,
    parsed.data.discountCode
  );

  if (created) {
    await notificationService.sendOrderConfirmation(order.id);
  }

  return NextResponse.json({ data: { orderId: order.id } }, { status: created ? 201 : 200 });
}
