import { prisma } from '@/lib/prisma';

export const pricingService = {
  async validateDiscount(
    code: string,
    cartTotal: number,
    userId?: string
  ): Promise<{ valid: boolean; discountAmount: number; error?: string }> {
    const discount = await prisma.discount.findUnique({ where: { code: code.toUpperCase() } });

    if (!discount || !discount.isActive) {
      return { valid: false, discountAmount: 0, error: 'Invalid or inactive discount code' };
    }
    if (discount.expiresAt && discount.expiresAt < new Date()) {
      return { valid: false, discountAmount: 0, error: 'Discount code has expired' };
    }
    if (discount.usageLimit !== null && discount.usageCount >= discount.usageLimit) {
      return { valid: false, discountAmount: 0, error: 'Discount code usage limit reached' };
    }
    if (discount.minOrderValue !== null && cartTotal < Number(discount.minOrderValue)) {
      return {
        valid: false,
        discountAmount: 0,
        error: `Minimum order value of ${discount.minOrderValue} required`,
      };
    }

    const discountAmount =
      discount.type === 'PERCENTAGE'
        ? (cartTotal * Number(discount.value)) / 100
        : Math.min(Number(discount.value), cartTotal);

    return { valid: true, discountAmount };
  },

  async applyDiscount(code: string) {
    await prisma.discount.update({
      where: { code: code.toUpperCase() },
      data: { usageCount: { increment: 1 } },
    });
  },

  async calculateOrderTotal(cartId: string, discountCode?: string) {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: { include: { variant: true } } },
    });
    if (!cart) throw new Error('Cart not found');

    const subtotal = cart.items.reduce(
      (sum, item) => sum + Number(item.variant.price) * item.quantity,
      0
    );

    const shippingCost = subtotal >= 5000 ? 0 : 250; // Free shipping over PKR 5000

    let discountAmount = 0;
    if (discountCode) {
      const result = await this.validateDiscount(discountCode, subtotal);
      if (result.valid) discountAmount = result.discountAmount;
    }

    const total = subtotal + shippingCost - discountAmount;

    return { subtotal, shippingCost, discountAmount, total };
  },
};
