import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const status = searchParams.get('status');
  const q = searchParams.get('q');
  const page = parseInt(searchParams.get('page') ?? '1');
  const pageSize = parseInt(searchParams.get('pageSize') ?? '25');

  const session = await auth();
  const isStaff = ['STAFF', 'ADMIN'].includes(session?.user?.role ?? '');

  const where: Prisma.OrderWhereInput = {
    ...(status && { status: status as Prisma.EnumOrderStatusFilter['equals'] }),
    ...(q && {
      OR: [
        { id: { contains: q, mode: 'insensitive' } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { guestEmail: { contains: q, mode: 'insensitive' } },
      ],
    }),
    // Non-staff can only see their own orders
    ...(!isStaff && session?.user && { userId: session.user.id }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { name: true, email: true } },
        items: { include: { variant: { include: { product: { select: { name: true } } } } } },
        shippingAddress: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json({ data: orders, total, page, pageSize });
}
