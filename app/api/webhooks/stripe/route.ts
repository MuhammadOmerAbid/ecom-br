import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { orderService } from '@/services/order.service';
import { notificationService } from '@/services/notification.service';
import { pricingService } from '@/services/pricing.service';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const intent = event.data.object as Stripe.PaymentIntent;
      const { cartId, discountCode } = intent.metadata;

      const order = await orderService.createFromCart(
        cartId,
        intent.id,
        intent.shipping?.address as unknown as string ?? '',
        intent.metadata.userId || undefined,
        intent.receipt_email || undefined,
        discountCode || undefined
      );

      if (discountCode) {
        await pricingService.applyDiscount(discountCode);
      }

      await notificationService.sendOrderConfirmation(order.id);
      break;
    }

    case 'payment_intent.payment_failed': {
      // Stock is NOT decremented until payment succeeds — nothing to reverse
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
