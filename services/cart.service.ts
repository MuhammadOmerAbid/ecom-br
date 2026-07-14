import { prisma } from '@/lib/prisma';

export const cartService = {
  async getOrCreateCart(userId?: string, sessionId?: string) {
    if (userId) {
      return prisma.cart.upsert({
        where: { userId },
        create: { userId },
        update: {},
        include: { items: { include: { variant: { include: { product: { include: { images: true } } } } } } },
      });
    }
    if (sessionId) {
      return prisma.cart.upsert({
        where: { sessionId },
        create: { sessionId, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
        update: {},
        include: { items: { include: { variant: { include: { product: { include: { images: true } } } } } } },
      });
    }
    throw new Error('userId or sessionId required');
  },

  async addItem(cartId: string, variantId: string, quantity: number) {
    const [inventory, existingItem] = await Promise.all([
      prisma.inventoryRecord.findUnique({ where: { variantId } }),
      prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } }),
    ]);

    // Check against the cart's resulting total, not just the increment — an
    // item already in the cart should still be capped at available stock.
    const requestedTotal = (existingItem?.quantity ?? 0) + quantity;
    if (!inventory || inventory.quantity < requestedTotal) {
      throw new Error('Insufficient stock');
    }

    return prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      create: { cartId, variantId, quantity },
      update: { quantity: { increment: quantity } },
    });
  },

  async updateItem(itemId: string, quantity: number) {
    if (quantity <= 0) {
      return prisma.cartItem.delete({ where: { id: itemId } });
    }
    return prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  },

  async removeItem(itemId: string) {
    return prisma.cartItem.delete({ where: { id: itemId } });
  },

  async mergeGuestCart(sessionId: string, userId: string) {
    const guestCart = await prisma.cart.findUnique({
      where: { sessionId },
      include: { items: true },
    });
    if (!guestCart) return;

    const userCart = await this.getOrCreateCart(userId);

    for (const item of guestCart.items) {
      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
        create: { cartId: userCart.id, variantId: item.variantId, quantity: item.quantity },
        update: { quantity: { increment: item.quantity } },
      });
    }

    await prisma.cart.delete({ where: { id: guestCart.id } });
  },

  async validateStock(cartId: string): Promise<{ valid: boolean; errors: string[] }> {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: { include: { variant: { include: { inventory: true } } } } },
    });

    if (!cart) return { valid: false, errors: ['Cart not found'] };

    const errors: string[] = [];
    for (const item of cart.items) {
      const available = item.variant.inventory?.quantity ?? 0;
      if (available < item.quantity) {
        errors.push(`${item.variant.sku}: only ${available} in stock`);
      }
    }

    return { valid: errors.length === 0, errors };
  },
};
