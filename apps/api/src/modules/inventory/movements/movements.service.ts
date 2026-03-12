import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { Prisma } from '@prisma/client';

const INCLUDE = {
  stockItem: { include: { product: true } },
  fromLocation: true,
  toLocation: true,
  user: { select: { firstName: true, lastName: true } },
} satisfies Prisma.StockMovementInclude;

@Injectable()
export class MovementsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    tenantId: string,
    filters: { stockItemId?: string; type?: string; dateFrom?: string; dateTo?: string; page?: string; pageSize?: string },
  ) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '50')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.StockMovementWhereInput = {
      tenantId,
      ...(filters.stockItemId ? { stockItemId: filters.stockItemId } : {}),
      ...(filters.type ? { type: filters.type as any } : {}),
      ...((filters.dateFrom || filters.dateTo)
        ? {
            createdAt: {
              ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
              ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
            },
          }
        : {}),
    };

    const [total, movements] = await Promise.all([
      this.prisma.stockMovement.count({ where }),
      this.prisma.stockMovement.findMany({
        where,
        include: INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return { data: movements, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findByStockItem(stockItemId: string, tenantId: string) {
    return this.prisma.stockMovement.findMany({
      where: { stockItemId, tenantId },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }
}
