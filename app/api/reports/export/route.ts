import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const orders = await prisma.order.findMany({
    where: {
      ...(from && { createdAt: { gte: new Date(from) } }),
      ...(to && { createdAt: { lte: new Date(to) } }),
    },
    include: {
      user: { select: { name: true, email: true } },
      items: { include: { variant: { include: { product: { select: { name: true } } } } } },
      shippingAddress: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const header = [
    'Order ID', 'Date', 'Customer Name', 'Customer Email',
    'Items', 'Subtotal', 'Discount Code', 'Discount Amount',
    'Shipping', 'Total', 'Status',
  ].join(',');

  const rows = orders.map((o) => {
    const customerName = o.user?.name ?? 'Guest';
    const customerEmail = o.user?.email ?? o.guestEmail ?? '';
    const items = o.items.map((i) => `${i.variant.product.name} x${i.quantity}`).join('; ');
    return [
      o.id, o.createdAt.toISOString().split('T')[0],
      `"${customerName}"`, customerEmail,
      `"${items}"`, o.subtotal, o.discountCode ?? '', o.discountAmount ?? 0,
      o.shippingCost, o.total, o.status,
    ].join(',');
  });

  const csv = [header, ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="orders-${Date.now()}.csv"`,
    },
  });
}
