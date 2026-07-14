import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      items: {
        include: {
          variant: {
            include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } },
          },
        },
      },
      shippingAddress: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const role = (session?.user as { role?: string })?.role;
  if (!role || (!['ADMIN', 'STAFF'].includes(role) && order.userId !== session?.user?.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({ data: order });
}
