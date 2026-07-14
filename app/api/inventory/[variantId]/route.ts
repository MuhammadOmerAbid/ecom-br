import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_request: NextRequest, { params }: { params: { variantId: string } }) {
  const record = await prisma.inventoryRecord.findUnique({
    where: { variantId: params.variantId },
    include: { variant: { include: { product: { select: { name: true, slug: true } } } } },
  });

  if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ data: record });
}
