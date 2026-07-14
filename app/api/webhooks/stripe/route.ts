import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { orderService } from '@/services/order.service';
import { notificationService } from '@/services/notification.service';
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
      const stripeAddress = intent.shipping?.address;

      if (!stripeAddress?.line1 || !stripeAddress.city || !stripeAddress.postal_code) {
        // Return a non-2xx so Stripe retries the webhook and the failure
        // shows up in the Stripe dashboard instead of silently dropping the order.
        return NextResponse.json(
          { error: 'PaymentIntent is missing a shipping address' },
          { status: 400 }
        );
      }

      // Idempotent — if the client's /api/checkout/confirm call already
      // created this order (it can race with this webhook), createFromCart
      // returns the existing order instead of erroring or double-decrementing
      // stock. Discount usage is also incremented inside createFromCart, so
      // it isn't repeated here.
      const { order, created } = await orderService.createFromCart(
        cartId,
        intent.id,
        {
          line1: stripeAddress.line1,
          line2: stripeAddress.line2 ?? undefined,
          city: stripeAddress.city,
          state: stripeAddress.state ?? '',
          postalCode: stripeAddress.postal_code,
          country: stripeAddress.country ?? 'PK',
        },
        intent.metadata.userId || undefined,
        intent.receipt_email || undefined,
        discountCode || undefined
      );

      if (created) {
        await notificationService.sendOrderConfirmation(order.id);
      }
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
