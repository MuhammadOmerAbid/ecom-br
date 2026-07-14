import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const period = (searchParams.get('period') ?? 'month') as 'day' | 'week' | 'month';

  const startDate = new Date();
  if (period === 'day') startDate.setDate(startDate.getDate() - 30);
  else if (period === 'week') startDate.setDate(startDate.getDate() - 84);
  else startDate.setMonth(startDate.getMonth() - 12);

  const orders = await prisma.order.findMany({
    where: {
      status: { in: ['PROCESSING', 'SHIPPED', 'DELIVERED'] },
      createdAt: { gte: startDate },
    },
    include: {
      items: { include: { variant: { include: { product: { include: { category: true } } } } } },
    },
    orderBy: { createdAt: 'asc' },
  });

  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
  const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

  // Revenue by category
  const categoryRevenue: Record<string, number> = {};
  for (const order of orders) {
    for (const item of order.items) {
      const cat = item.variant.product.category.name;
      categoryRevenue[cat] = (categoryRevenue[cat] ?? 0) + Number(item.unitPrice) * item.quantity;
    }
  }

  // Top 10 bestsellers
  const salesByVariant: Record<string, { name: string; qty: number; revenue: number }> = {};
  for (const order of orders) {
    for (const item of order.items) {
      const key = item.variantId;
      if (!salesByVariant[key]) {
        salesByVariant[key] = { name: item.variant.product.name, qty: 0, revenue: 0 };
      }
      salesByVariant[key].qty += item.quantity;
      salesByVariant[key].revenue += Number(item.unitPrice) * item.quantity;
    }
  }
  const bestsellers = Object.entries(salesByVariant)
    .sort((a, b) => b[1].qty - a[1].qty)
    .slice(0, 10)
    .map(([variantId, data]) => ({ variantId, ...data }));

  return NextResponse.json({
    data: {
      totalRevenue,
      averageOrderValue,
      orderCount: orders.length,
      categoryRevenue,
      bestsellers,
    },
  });
}
