import { NextRequest, NextResponse } from 'next/server';
import { inventoryService } from '@/services/inventory.service';
import { auth } from '@/lib/auth';
import { parse } from 'csv-parse/sync';

export async function POST(request: NextRequest) {
  const session = await auth();
  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (!file.name.endsWith('.csv')) return NextResponse.json({ error: 'Only CSV files accepted' }, { status: 400 });

  const text = await file.text();

  let records: string[][];
  try {
    // Handles quoted fields (e.g. reasons containing commas) correctly,
    // unlike a naive line.split(',').
    records = parse(text, { skip_empty_lines: true, trim: true });
  } catch {
    return NextResponse.json({ error: 'Could not parse CSV file' }, { status: 400 });
  }

  const [, ...dataRows] = records; // skip header row
  const rows = dataRows
    .map(([sku, adjustment, reason]) => ({
      sku,
      adjustment: parseInt(adjustment ?? '0', 10),
      reason: reason || 'CSV Import',
    }))
    .filter((r) => r.sku && !isNaN(r.adjustment));

  const userId = session?.user?.id ?? 'system';
  const result = await inventoryService.bulkAdjustFromCSV(rows, userId);

  return NextResponse.json({ data: result });
}
