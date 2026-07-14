import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

const variantSchema = z.object({
  sku: z.string().min(1),
  color: z.string().optional(),
  size: z.string().optional(),
  material: z.string().optional(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional().nullable(),
  initialQty: z.number().int().min(0).default(0),
});

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  categoryId: z.string().cuid(),
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(false),
  variants: z.array(variantSchema).default([]),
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

  const where: Prisma.ProductWhereInput = {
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

  const orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' as const };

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

  const { name, description, categoryId, tags, isActive, variants } = parsed.data;
  const slug = name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name,
        slug,
        description,
        categoryId,
        tags,
        isActive,
        variants: variants.length > 0 ? {
          create: variants.map(({ sku, color, size, material, price, compareAtPrice, initialQty }) => ({
            sku,
            color: color || null,
            size: size || null,
            material: material || null,
            price,
            compareAtPrice: compareAtPrice ?? null,
            inventory: { create: { quantity: initialQty } },
          })),
        } : undefined,
      },
      include: { category: true, images: true, variants: { include: { inventory: true } } },
    });
    return created;
  });

  return NextResponse.json({ data: product }, { status: 201 });
}
