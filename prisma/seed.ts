import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Admin user
  const adminHash = await bcrypt.hash('Admin@1234', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@luminadecor.com' },
    update: {},
    create: {
      email: 'admin@luminadecor.com',
      name: 'Admin',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });
  console.log('Admin user:', admin.email);

  // Staff user
  const staffHash = await bcrypt.hash('Staff@1234', 12);
  await prisma.user.upsert({
    where: { email: 'staff@luminadecor.com' },
    update: {},
    create: {
      email: 'staff@luminadecor.com',
      name: 'Staff',
      passwordHash: staffHash,
      role: 'STAFF',
    },
  });

  // Categories
  const living = await prisma.category.upsert({
    where: { slug: 'living-room' },
    update: {},
    create: { name: 'Living Room', slug: 'living-room' },
  });
  const bedroom = await prisma.category.upsert({
    where: { slug: 'bedroom' },
    update: {},
    create: { name: 'Bedroom', slug: 'bedroom' },
  });
  await prisma.category.upsert({
    where: { slug: 'dining' },
    update: {},
    create: { name: 'Dining', slug: 'dining' },
  });
  await prisma.category.upsert({
    where: { slug: 'lighting' },
    update: {},
    create: { name: 'Lighting', slug: 'lighting' },
  });

  // Sub-categories
  await prisma.category.upsert({
    where: { slug: 'sofas' },
    update: {},
    create: { name: 'Sofas', slug: 'sofas', parentId: living.id },
  });
  await prisma.category.upsert({
    where: { slug: 'cushions' },
    update: {},
    create: { name: 'Cushions', slug: 'cushions', parentId: living.id },
  });
  await prisma.category.upsert({
    where: { slug: 'bedding' },
    update: {},
    create: { name: 'Bedding', slug: 'bedding', parentId: bedroom.id },
  });

  // Sample product
  const product = await prisma.product.upsert({
    where: { slug: 'ivory-velvet-cushion' },
    update: {},
    create: {
      name: 'Ivory Velvet Cushion',
      slug: 'ivory-velvet-cushion',
      description: 'A luxuriously soft velvet cushion in a timeless ivory tone. Handcrafted with a feather-down insert for unparalleled comfort.',
      categoryId: living.id,
      isActive: true,
      tags: ['cushion', 'velvet', 'ivory', 'living room'],
      variants: {
        create: [
          {
            sku: 'IVC-45-IV',
            color: 'Ivory',
            size: '45cm',
            material: 'Velvet',
            price: 1800,
            compareAtPrice: 2400,
            inventory: { create: { quantity: 50, reorderPoint: 10, reorderQty: 30 } },
          },
          {
            sku: 'IVC-60-IV',
            color: 'Ivory',
            size: '60cm',
            material: 'Velvet',
            price: 2400,
            compareAtPrice: 3200,
            inventory: { create: { quantity: 25, reorderPoint: 5, reorderQty: 20 } },
          },
        ],
      },
    },
  });
  console.log('Sample product:', product.name);

  // Welcome discount
  await prisma.discount.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderValue: 2000,
      usageLimit: 500,
      isActive: true,
    },
  });

  console.log('Seed complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
