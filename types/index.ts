import type { Role, OrderStatus, DiscountType } from '@prisma/client';

export type { Role, OrderStatus, DiscountType };

export interface ApiResponse<T> {
  data: T;
  total?: number;
  page?: number;
  pageSize?: number;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

export interface StockAdjustmentPayload {
  variantId: string;
  delta: number;
  source: string;
  reason?: string;
}

export interface OrderCreatePayload {
  cartId: string;
  stripePaymentIntentId: string;
  shippingAddressId: string;
  userId?: string;
  guestEmail?: string;
  discountCode?: string;
}

export interface PricingResult {
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
}

// Session user extension
declare module 'next-auth' {
  interface User { role: Role; passwordHash?: string | null }
  interface Session { user: { id: string; role: Role; name?: string | null; email?: string | null; image?: string | null } }
}

declare module '@auth/core/jwt' {
  interface JWT { id: string; role: Role }
}
