import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { inventoryService } from '@/services/inventory.service';
import { z } from 'zod';

const schema = z.object({
  variantId: z.string().cuid(),
  amount: z.number().int(),
  reason: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
  }

  const record = await inventoryService.adjustStock(
    parsed.data.variantId,
    parsed.data.amount,
    parsed.data.reason,
    session!.user.id
  );

  return NextResponse.json({ data: record });
}
