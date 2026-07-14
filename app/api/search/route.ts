import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';

  if (q.length < 2) {
    return NextResponse.json({ data: [] });
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isArchived: false,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { tags: { has: q.toLowerCase() } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
      ],
    },
    take: 20,
    include: {
      images: { where: { isPrimary: true }, take: 1 },
      variants: { take: 1, include: { inventory: true } },
      category: { select: { name: true, slug: true } },
    },
  });

  return NextResponse.json({ data: products });
}
