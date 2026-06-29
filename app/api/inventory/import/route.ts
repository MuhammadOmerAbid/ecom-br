import { NextRequest, NextResponse } from 'next/server';
import { inventoryService } from '@/services/inventory.service';

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (!file.name.endsWith('.csv')) return NextResponse.json({ error: 'Only CSV files accepted' }, { status: 400 });

  const source = request.headers.get('x-user-id') ?? 'IMPORT';
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await inventoryService.bulkAdjustFromCSV(buffer, source);

  return NextResponse.json({ data: result });
}
