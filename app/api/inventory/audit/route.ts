import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const page = parseInt(searchParams.get('page') ?? '1');
  const pageSize = parseInt(searchParams.get('pageSize') ?? '50');

  const [audits, total] = await Promise.all([
    prisma.inventoryAudit.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        inventory: { include: { variant: { include: { product: { select: { name: true } } } } } },
      },
    }),
    prisma.inventoryAudit.count(),
  ]);

  return NextResponse.json({ data: audits, total, page, pageSize });
}
