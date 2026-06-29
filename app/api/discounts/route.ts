import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

export async function GET() {
  const discounts = await prisma.discount.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ data: discounts });
}

const schema = z.object({
  code: z.string().min(3).toUpperCase(),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.number().positive(),
  minOrderValue: z.number().optional(),
  usageLimit: z.number().int().optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 });

  const existing = await prisma.discount.findUnique({ where: { code: parsed.data.code } });
  if (existing) return NextResponse.json({ error: 'Code already exists' }, { status: 409 });

  const discount = await prisma.discount.create({ data: { ...parsed.data, expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : undefined } });
  return NextResponse.json({ data: discount }, { status: 201 });
}
