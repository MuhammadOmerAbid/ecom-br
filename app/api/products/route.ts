import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  categoryId: z.string().cuid(),
  tags: z.array(z.string()).default([]),
});

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const category = searchParams.get('category');
  const page = parseInt(searchParams.get('page') ?? '1');
  const pageSize = parseInt(searchParams.get('pageSize') ?? '24');
  const sort = searchParams.get('sort') ?? 'newest';
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');
  const inStock = searchParams.get('inStock') === 'true';

  const where: Parameters<typeof prisma.product.findMany>[0]['where'] = {
    isActive: true,
    isArchived: false,
    ...(category && { category: { slug: category } }),
    ...(minPrice || maxPrice
      ? {
          variants: {
            some: {
              price: {
                ...(minPrice && { gte: parseFloat(minPrice) }),
                ...(maxPrice && { lte: parseFloat(maxPrice) }),
              },
            },
          },
        }
      : {}),
    ...(inStock && { variants: { some: { inventory: { quantity: { gt: 0 } } } } }),
  };

  const orderBy: Parameters<typeof prisma.product.findMany>[0]['orderBy'] = (() => {
    switch (sort) {
      case 'price_asc': return { variants: { _min: { price: 'asc' as const } } };
      case 'price_desc': return { variants: { _min: { price: 'desc' as const } } };
      default: return { createdAt: 'desc' as const };
    }
  })();

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: true,
        images: { where: { isPrimary: true }, take: 1 },
        variants: { include: { inventory: true }, take: 1 },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({ data: products, total, page, pageSize, hasMore: page * pageSize < total });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
  }

  const { name, description, categoryId, tags } = parsed.data;
  const slug = name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');

  const product = await prisma.product.create({
    data: { name, slug, description, categoryId, tags, isActive: false },
    include: { category: true, images: true, variants: true },
  });

  return NextResponse.json({ data: product }, { status: 201 });
}
