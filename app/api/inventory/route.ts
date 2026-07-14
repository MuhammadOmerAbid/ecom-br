import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const status = searchParams.get('status'); // OK | LOW | OUT
  const q = searchParams.get('q');

  const records = await prisma.inventoryRecord.findMany({
    where: {
      ...(status === 'OUT' && { quantity: 0 }),
      ...(status === 'LOW' && { quantity: { gt: 0 } }),
      ...(q && {
        variant: {
          OR: [
            { sku: { contains: q, mode: 'insensitive' } },
            { product: { name: { contains: q, mode: 'insensitive' } } },
          ],
        },
      }),
    },
    include: {
      variant: {
        include: { product: { select: { name: true, slug: true } } },
      },
    },
    orderBy: { quantity: 'asc' },
  });

  const enriched = records.filter((r) => {
    if (status === 'OK') return r.quantity > r.reorderPoint;
    if (status === 'LOW') return r.quantity > 0 && r.quantity <= r.reorderPoint;
    if (status === 'OUT') return r.quantity === 0;
    return true;
  });

  return NextResponse.json({ data: enriched });
}
