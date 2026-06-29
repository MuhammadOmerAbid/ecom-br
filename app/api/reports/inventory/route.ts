import { NextResponse } from 'next/server';
import { inventoryService } from '@/services/inventory.service';

export async function GET() {
  const lowStock = await inventoryService.getLowStockVariants();

  const summary = {
    lowStockCount: lowStock.length,
    outOfStockCount: lowStock.filter((v) => v.inventory?.quantity === 0).length,
    items: lowStock,
  };

  return NextResponse.json({ data: summary });
}
