import { NextRequest, NextResponse } from 'next/server';
import { cartService } from '@/services/cart.service';

export async function PATCH(request: NextRequest, { params }: { params: { itemId: string } }) {
  const { quantity } = await request.json();
  const cart = await cartService.updateItem(params.itemId, quantity);
  return NextResponse.json({ data: cart });
}

export async function DELETE(_request: NextRequest, { params }: { params: { itemId: string } }) {
  const cart = await cartService.removeItem(params.itemId);
  return NextResponse.json({ data: cart });
}
