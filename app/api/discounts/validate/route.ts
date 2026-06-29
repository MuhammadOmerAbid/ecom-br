import { NextRequest, NextResponse } from 'next/server';
import { pricingService } from '@/services/pricing.service';
import { z } from 'zod';

const schema = z.object({
  code: z.string().min(1),
  cartTotal: z.number().positive(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const result = await pricingService.validateDiscount(parsed.data.code, parsed.data.cartTotal);

  if (!result.valid) {
    return NextResponse.json({ error: result.error }, { status: 422 });
  }

  return NextResponse.json({ data: { discountAmount: result.discountAmount } });
}
