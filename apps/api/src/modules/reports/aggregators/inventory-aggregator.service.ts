import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class InventoryAggregatorService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(tenantId: string, dateRange: { from: Date; to: Date }) {
    const [totalItems, itemsByStatusRaw, products, movements] = await Promise.all([
      this.prisma.stockItem.count({ where: { tenantId } }),
      this.prisma.stockItem.groupBy({ by: ['status'], where: { tenantId }, _count: true }),
      this.prisma.product.findMany({ where: { tenantId, isActive: true }, include: { stockItems: true } }),
      this.prisma.stockMovement.findMany({
        where: { tenantId, createdAt: { gte: dateRange.from, lte: dateRange.to } },
        include: { stockItem: { include: { product: { select: { id: true, name: true } } } } },
      }),
    ]);

    const itemsByStatus = itemsByStatusRaw.map(r => ({ name: r.status, value: r._count }));
    const rentedCount = itemsByStatusRaw.find(r => r.status === 'RENTED')?._count ?? 0;
    const utilizationRate = totalItems > 0 ? Math.round((rentedCount / totalItems) * 1000) / 10 : 0;

    const lowStockProducts = products
      .filter(p => {
        const available = p.stockItems.filter(i => i.status === 'AVAILABLE').length;
        return available < p.minStock;
      })
      .map(p => ({ id: p.id, name: p.name, sku: p.sku, available: p.stockItems.filter(i => i.status === 'AVAILABLE').length, minStock: p.minStock }));

    // movementsByType
    const mvtMap: Record<string, number> = {};
    for (const m of movements) { mvtMap[m.type] = (mvtMap[m.type] ?? 0) + 1; }
    const movementsByType = Object.entries(mvtMap).map(([type, count]) => ({ type, count }));

    // topRentedProducts: count CHECK_OUT movements per product
    const productRentCount = new Map<string, { name: string; count: number }>();
    for (const m of movements.filter(m => m.type === 'CHECK_OUT')) {
      const pid = m.stockItem.product.id;
      const pname = m.stockItem.product.name;
      if (!productRentCount.has(pid)) productRentCount.set(pid, { name: pname, count: 0 });
      productRentCount.get(pid)!.count++;
    }
    const topRentedProducts = [...productRentCount.values()].sort((a, b) => b.count - a.count).slice(0, 10);

    return {
      totalProducts: products.length,
      totalItems,
      itemsByStatus,
      utilizationRate,
      lowStockProducts,
      topRentedProducts,
      movementsByType,
    };
  }
}
