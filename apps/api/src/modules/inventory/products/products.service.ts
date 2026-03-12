import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';

const INCLUDE = {
  category: true,
  _count: { select: { stockItems: true } },
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private async enrichWithStock(products: any[]) {
    if (products.length === 0) return products;
    const ids = products.map((p) => p.id);
    const counts = await this.prisma.stockItem.groupBy({
      by: ['productId', 'status'],
      where: { productId: { in: ids } },
      _count: true,
    });
    const map = new Map<string, Record<string, number>>();
    for (const row of counts) {
      if (!map.has(row.productId)) map.set(row.productId, {});
      map.get(row.productId)![row.status] = row._count;
    }
    return products.map((p) => {
      const s = map.get(p.id) ?? {};
      const total = Object.values(s).reduce((a, b) => a + b, 0);
      return {
        ...p,
        stock: {
          total,
          available: s['AVAILABLE'] ?? 0,
          rented: s['RENTED'] ?? 0,
          maintenance: s['MAINTENANCE'] ?? 0,
        },
      };
    });
  }

  async findAll(
    tenantId: string,
    filters: { search?: string; categoryId?: string; isActive?: string; lowStock?: string; page?: string; pageSize?: string },
  ) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.ProductWhereInput = {
      tenantId,
      ...(filters.isActive !== undefined ? { isActive: filters.isActive === 'true' } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.search
        ? { OR: [{ name: { contains: filters.search, mode: 'insensitive' } }, { sku: { contains: filters.search, mode: 'insensitive' } }] }
        : {}),
    };

    const [total, products] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({ where, include: INCLUDE, orderBy: { name: 'asc' }, skip, take: pageSize }),
    ]);

    let enriched = await this.enrichWithStock(products);

    if (filters.lowStock === 'true') {
      enriched = enriched.filter((p) => (p.stock?.available ?? 0) < p.minStock);
    }

    return { data: enriched, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
      include: { ...INCLUDE, stockItems: { include: { location: true }, orderBy: { createdAt: 'desc' } } },
    });
    if (!product) throw new NotFoundException('Product not found');
    const [enriched] = await this.enrichWithStock([product]);
    return enriched;
  }

  async create(dto: CreateProductDto, tenantId: string) {
    const existing = await this.prisma.product.findFirst({ where: { tenantId, sku: dto.sku } });
    if (existing) throw new BadRequestException(`SKU '${dto.sku}' already exists`);
    return this.prisma.product.create({ data: { ...dto, tenantId }, include: INCLUDE });
  }

  async update(id: string, dto: UpdateProductDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.product.update({ where: { id }, data: dto, include: INCLUDE });
  }

  async deactivate(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.product.update({ where: { id }, data: { isActive: false } });
  }

  async getStats(tenantId: string) {
    const [totalProducts, statusGroups] = await Promise.all([
      this.prisma.product.count({ where: { tenantId, isActive: true } }),
      this.prisma.stockItem.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: true,
      }),
    ]);

    const statusMap: Record<string, number> = {};
    for (const g of statusGroups) statusMap[g.status] = g._count;

    const totalItems = Object.values(statusMap).reduce((a, b) => a + b, 0);

    const allProducts = await this.prisma.product.findMany({
      where: { tenantId, isActive: true },
      include: { _count: { select: { stockItems: true } } },
    });
    const stockCounts = await this.prisma.stockItem.groupBy({
      by: ['productId', 'status'],
      where: { tenantId, status: 'AVAILABLE' },
      _count: true,
    });
    const availMap = new Map<string, number>();
    for (const r of stockCounts) availMap.set(r.productId, r._count);

    const lowStockProducts = allProducts.filter(
      (p) => (availMap.get(p.id) ?? 0) < p.minStock,
    );

    return {
      totalProducts,
      totalItems,
      availableItems: statusMap['AVAILABLE'] ?? 0,
      rentedItems: statusMap['RENTED'] ?? 0,
      maintenanceItems: statusMap['MAINTENANCE'] ?? 0,
      lowStockProducts: lowStockProducts.slice(0, 10),
    };
  }
}
