import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const schema = z.object({
  isActive: z.boolean().optional(),
  usageLimit: z.number().int().positive().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
});

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 });

  const discount = await prisma.discount.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : parsed.data.expiresAt,
    },
  });

  return NextResponse.json({ data: discount });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.discount.delete({ where: { id: params.id } });
  return NextResponse.json({ message: 'Deleted' });
}
