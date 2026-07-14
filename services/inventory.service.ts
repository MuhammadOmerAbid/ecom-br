import { prisma } from '@/lib/prisma';
import type { AuditSource, Prisma } from '@prisma/client';
import { notificationService } from './notification.service';

// Subset of the Prisma client available inside `prisma.$transaction(async (tx) => ...)`.
type Tx = Prisma.TransactionClient;

export const inventoryService = {
  /**
   * Decrements stock for each item, using `SELECT ... FOR UPDATE` to serialize
   * concurrent buyers of the same variant.
   *
   * Pass `tx` when this needs to participate in a caller's existing transaction
   * (e.g. order creation) — calling `prisma.$transaction` again from inside
   * another open transaction opens a second pooled connection and can deadlock
   * or exhaust the pool under load. Omit `tx` for standalone callers.
   */
  async decrementStock(
    items: { variantId: string; quantity: number }[],
    orderId: string,
    userId: string,
    tx?: Tx
  ) {
    const run = async (client: Tx) => {
      for (const { variantId, quantity } of items) {
        // Row-level lock prevents race conditions (two users buying last item simultaneously)
        const record = await client.$queryRaw<{ id: string; quantity: number }[]>`
          SELECT id, quantity FROM "InventoryRecord"
          WHERE "variantId" = ${variantId}
          FOR UPDATE
        `;

        if (!record[0]) throw new Error(`No inventory record for variant ${variantId}`);
        if (record[0].quantity < quantity) {
          throw new Error(`Insufficient stock for variant ${variantId}`);
        }

        const newQty = record[0].quantity - quantity;

        await client.inventoryRecord.update({
          where: { variantId },
          data: { quantity: newQty },
        });

        await client.inventoryAudit.create({
          data: {
            inventoryId: record[0].id,
            userId,
            changeAmount: -quantity,
            resultingBalance: newQty,
            reason: `Order ${orderId}`,
            source: 'ORDER' as AuditSource,
            orderId,
          },
        });
      }
    };

    return tx ? run(tx) : prisma.$transaction(run);
  },

  async reinstateStock(
    items: { variantId: string; quantity: number }[],
    orderId: string,
    userId: string,
    tx?: Tx
  ) {
    const run = async (client: Tx) => {
      for (const { variantId, quantity } of items) {
        const record = await client.inventoryRecord.update({
          where: { variantId },
          data: { quantity: { increment: quantity } },
        });

        await client.inventoryAudit.create({
          data: {
            inventoryId: record.id,
            userId,
            changeAmount: quantity,
            resultingBalance: record.quantity,
            reason: `Reinstate — order ${orderId} cancelled`,
            source: 'ORDER' as AuditSource,
            orderId,
          },
        });
      }
    };

    return tx ? run(tx) : prisma.$transaction(run);
  },

  async adjustStock(
    variantId: string,
    amount: number,
    reason: string,
    userId: string,
    source: AuditSource = 'MANUAL'
  ) {
    return prisma.$transaction(async (tx) => {
      const record = await tx.inventoryRecord.update({
        where: { variantId },
        data: { quantity: { increment: amount } },
      });

      await tx.inventoryAudit.create({
        data: {
          inventoryId: record.id,
          userId,
          changeAmount: amount,
          resultingBalance: record.quantity,
          reason,
          source,
        },
      });

      // Trigger low-stock alert if threshold crossed
      if (record.quantity <= record.reorderPoint && record.quantity > 0) {
        await notificationService.sendLowStockAlert([variantId]);
      }

      return record;
    });
  },

  async bulkAdjustFromCSV(
    rows: { sku: string; adjustment: number; reason: string }[],
    userId: string
  ) {
    const results: { sku: string; success: boolean; error?: string }[] = [];

    for (const row of rows) {
      try {
        const variant = await prisma.productVariant.findUnique({ where: { sku: row.sku } });
        if (!variant) throw new Error(`SKU not found: ${row.sku}`);

        await this.adjustStock(variant.id, row.adjustment, row.reason, userId, 'CSV_IMPORT');
        results.push({ sku: row.sku, success: true });
      } catch (err) {
        results.push({
          sku: row.sku,
          success: false,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return results;
  },

  async getLowStockVariants() {
    return prisma.$queryRaw<{ variantId: string; sku: string; quantity: number; reorderPoint: number }[]>`
      SELECT ir."variantId", pv.sku, ir.quantity, ir."reorderPoint"
      FROM "InventoryRecord" ir
      JOIN "ProductVariant" pv ON pv.id = ir."variantId"
      WHERE ir.quantity <= ir."reorderPoint"
      ORDER BY ir.quantity ASC
    `;
  },
};
