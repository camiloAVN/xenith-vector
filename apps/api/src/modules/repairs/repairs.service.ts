import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Prisma, RepairStatus, StockItemStatus, MovementType } from '@prisma/client';
import { CreateRepairDto, CompleteRepairDto } from './dto/create-repair.dto';
import { UpdateRepairDto } from './dto/update-repair.dto';

const REPAIR_INCLUDE = {
  stockItem: {
    include: {
      product: { include: { category: true } },
      location: true,
    },
  },
  reporter: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.RepairInclude;

@Injectable()
export class RepairsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    tenantId: string,
    filters: { status?: string; stockItemId?: string; page?: string; pageSize?: string },
  ) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.RepairWhereInput = {
      tenantId,
      ...(filters.status ? { status: filters.status as RepairStatus } : {}),
      ...(filters.stockItemId ? { stockItemId: filters.stockItemId } : {}),
    };

    const [total, repairs] = await Promise.all([
      this.prisma.repair.count({ where }),
      this.prisma.repair.findMany({
        where,
        include: REPAIR_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return { data: repairs, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const repair = await this.prisma.repair.findFirst({
      where: { id, tenantId },
      include: REPAIR_INCLUDE,
    });
    if (!repair) throw new NotFoundException('Repair not found');
    return repair;
  }

  async getStats(tenantId: string) {
    const groups = await this.prisma.repair.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true,
    });
    const map: Record<string, number> = {};
    for (const g of groups) map[g.status] = g._count;
    return {
      open: map['OPEN'] ?? 0,
      inProgress: map['IN_PROGRESS'] ?? 0,
      completed: map['COMPLETED'] ?? 0,
      cancelled: map['CANCELLED'] ?? 0,
      total: Object.values(map).reduce((a, b) => a + b, 0),
    };
  }

  async create(dto: CreateRepairDto, tenantId: string, userId: string) {
    const item = await this.prisma.stockItem.findFirst({
      where: { id: dto.stockItemId, tenantId },
    });
    if (!item) throw new NotFoundException('Stock item not found');
    if (item.status === StockItemStatus.RETIRED) {
      throw new BadRequestException('Cannot create repair for a retired item');
    }

    const now = new Date();
    const [repair] = await this.prisma.$transaction(async (tx) => {
      // Send item to MAINTENANCE if not already there
      if (item.status !== StockItemStatus.MAINTENANCE) {
        await tx.stockItem.update({
          where: { id: item.id },
          data: { status: StockItemStatus.MAINTENANCE, lastMovementAt: now },
        });
        await tx.stockMovement.create({
          data: {
            tenantId,
            stockItemId: item.id,
            type: MovementType.MAINTENANCE_OUT,
            fromLocationId: item.locationId,
            userId,
            notes: dto.notes ?? dto.failureDescription,
          },
        });
      }

      const repair = await tx.repair.create({
        data: {
          tenantId,
          stockItemId: dto.stockItemId,
          reportedById: userId,
          failureDescription: dto.failureDescription,
          estimatedCost: dto.estimatedCost ?? null,
          technicianName: dto.technicianName ?? null,
          startDate: now,
        },
        include: REPAIR_INCLUDE,
      });

      return [repair];
    });

    return repair;
  }

  async update(id: string, dto: UpdateRepairDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.repair.update({
      where: { id },
      data: dto,
      include: REPAIR_INCLUDE,
    });
  }

  async complete(id: string, dto: CompleteRepairDto, tenantId: string, userId: string) {
    const repair = await this.findById(id, tenantId);
    if (repair.status === RepairStatus.COMPLETED || repair.status === RepairStatus.CANCELLED) {
      throw new BadRequestException(`Repair is already ${repair.status.toLowerCase()}`);
    }

    const returnStatus = dto.returnStatus ?? StockItemStatus.AVAILABLE;
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.repair.update({
        where: { id },
        data: {
          status: RepairStatus.COMPLETED,
          endDate: now,
          actualCost: dto.actualCost ?? null,
          resolution: dto.resolution ?? null,
          returnStatus,
        },
      }),
      this.prisma.stockItem.update({
        where: { id: repair.stockItemId },
        data: { status: returnStatus, lastMovementAt: now },
      }),
      this.prisma.stockMovement.create({
        data: {
          tenantId,
          stockItemId: repair.stockItemId,
          type: MovementType.MAINTENANCE_IN,
          toLocationId: repair.stockItem.locationId,
          userId,
          notes: dto.resolution ?? 'Reparación completada',
        },
      }),
    ]);

    return this.findById(id, tenantId);
  }

  async cancel(id: string, tenantId: string, userId: string) {
    const repair = await this.findById(id, tenantId);
    if (repair.status === RepairStatus.COMPLETED || repair.status === RepairStatus.CANCELLED) {
      throw new BadRequestException(`Repair is already ${repair.status.toLowerCase()}`);
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.repair.update({
        where: { id },
        data: { status: RepairStatus.CANCELLED, endDate: now },
      }),
      this.prisma.stockItem.update({
        where: { id: repair.stockItemId },
        data: { status: StockItemStatus.AVAILABLE, lastMovementAt: now },
      }),
      this.prisma.stockMovement.create({
        data: {
          tenantId,
          stockItemId: repair.stockItemId,
          type: MovementType.MAINTENANCE_IN,
          userId,
          notes: 'Reparación cancelada — ítem reintegrado',
        },
      }),
    ]);

    return this.findById(id, tenantId);
  }
}
