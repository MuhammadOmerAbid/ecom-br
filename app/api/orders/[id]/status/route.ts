import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { orderService } from '@/services/order.service';
import { z } from 'zod';

const schema = z.object({
  status: z.enum(['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  trackingNumber: z.string().optional(),
  carrier: z.string().optional(),
});

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.status === 'SHIPPED' && (!parsed.data.trackingNumber || !parsed.data.carrier)) {
    return NextResponse.json(
      { error: 'trackingNumber and carrier are both required when marking an order as shipped' },
      { status: 400 }
    );
  }

  const order = await orderService.advanceStatus(
    params.id,
    parsed.data.status,
    session!.user.id,
    parsed.data.trackingNumber
      ? { trackingNumber: parsed.data.trackingNumber, carrier: parsed.data.carrier ?? '' }
      : undefined
  );

  return NextResponse.json({ data: order });
}
