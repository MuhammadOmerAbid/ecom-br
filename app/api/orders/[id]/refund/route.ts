import { NextRequest, NextResponse } from 'next/server';
import { orderService } from '@/services/order.service';
import { z } from 'zod';

const schema = z.object({
  amount: z.number().positive().optional(), // omit for full refund
});

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const order = await orderService.refundOrder(params.id, parsed.data.amount);
  return NextResponse.json({ data: order });
}
