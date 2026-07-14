import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { pricingService } from '@/services/pricing.service';
import { cartService } from '@/services/cart.service';
import { z } from 'zod';

const schema = z.object({
  cartId: z.string(),
  discountCode: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const { cartId, discountCode } = parsed.data;

  // Validate stock before creating intent
  const { valid, errors } = await cartService.validateStock(cartId);
  if (!valid) {
    return NextResponse.json({ error: 'Stock issues', details: errors }, { status: 409 });
  }

  const { total } = await pricingService.calculateOrderTotal(cartId, discountCode);

  const intent = await stripe.paymentIntents.create({
    amount: Math.round(total * 100), // Stripe uses smallest currency unit
    currency: 'pkr',
    metadata: { cartId, discountCode: discountCode ?? '' },
    automatic_payment_methods: { enabled: true },
  });

  return NextResponse.json({ clientSecret: intent.client_secret });
}
