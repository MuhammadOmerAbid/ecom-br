import { NextRequest, NextResponse } from 'next/server';
import { cartService } from '@/services/cart.service';
import { auth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await auth();
  const cartId = request.nextUrl.searchParams.get('cartId');

  if (!cartId && !session) {
    return NextResponse.json({ error: 'cartId required for guest' }, { status: 400 });
  }

  const cart = await cartService.getOrCreateCart(session?.user?.id, cartId ?? undefined);
  return NextResponse.json({ data: cart });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const { cartId, variantId, quantity } = await request.json();

  const cart = await cartService.addItem(
    cartId,
    variantId,
    quantity ?? 1,
    session?.user?.id
  );
  return NextResponse.json({ data: cart });
}
