import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateStockItemDto } from './dto/create-stock-item.dto';
import { UpdateStockItemDto } from './dto/update-stock-item.dto';
import { CheckOutDto, CheckInDto, BulkCreateDto, MaintenanceDto } from './dto/stock-movement.dto';
import { MovementType, Prisma, StockItemStatus } from '@prisma/client';

const ITEM_INCLUDE = {
  product: { include: { category: true } },
  location: true,
} satisfies Prisma.StockItemInclude;

@Injectable()
export class StockItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    tenantId: string,
    filters: { productId?: string; status?: string; locationId?: string; search?: string; page?: string; pageSize?: string },
  ) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.StockItemWhereInput = {
      tenantId,
      ...(filters.productId ? { productId: filters.productId } : {}),
      ...(filters.status ? { status: filters.status as StockItemStatus } : {}),
      ...(filters.locationId ? { locationId: filters.locationId } : {}),
      ...(filters.search
        ? {
            OR: [
              { serialNumber: { contains: filters.search, mode: 'insensitive' } },
              { barcode: { contains: filters.search, mode: 'insensitive' } },
              { product: { name: { contains: filters.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.stockItem.count({ where }),
      this.prisma.stockItem.findMany({ where, include: ITEM_INCLUDE, orderBy: { createdAt: 'desc' }, skip, take: pageSize }),
    ]);

    return { data: items, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const item = await this.prisma.stockItem.findFirst({
      where: { id, tenantId },
      include: {
        ...ITEM_INCLUDE,
        movements: {
          include: { fromLocation: true, toLocation: true, user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });
    if (!item) throw new NotFoundException('Stock item not found');
    return item;
  }

  async findBySerial(serialNumber: string, tenantId: string) {
    const item = await this.prisma.stockItem.findFirst({
      where: { serialNumber, tenantId },
      include: ITEM_INCLUDE,
    });
    if (!item) throw new NotFoundException('Stock item not found');
    return item;
  }

  async findByBarcode(barcode: string, tenantId: string) {
    const item = await this.prisma.stockItem.findFirst({
      where: { barcode, tenantId },
      include: ITEM_INCLUDE,
    });
    if (!item) throw new NotFoundException('Stock item not found');
    return item;
  }

  async create(dto: CreateStockItemDto, tenantId: string) {
    if (dto.serialNumber) {
      const exists = await this.prisma.stockItem.findFirst({ where: { tenantId, serialNumber: dto.serialNumber } });
      if (exists) throw new BadRequestException(`Serial number '${dto.serialNumber}' already exists`);
    }
    const { acquiredAt, ...rest } = dto;
    return this.prisma.stockItem.create({
      data: { ...rest, tenantId, ...(acquiredAt ? { acquiredAt: new Date(acquiredAt) } : {}) },
      include: ITEM_INCLUDE,
    });
  }

  async bulkCreate(dto: BulkCreateDto, tenantId: string) {
    const items = await Promise.all(
      Array.from({ length: dto.quantity }).map(() =>
        this.prisma.stockItem.create({
          data: { tenantId, productId: dto.productId, locationId: dto.locationId },
          include: ITEM_INCLUDE,
        }),
      ),
    );
    return items;
  }

  async update(id: string, dto: UpdateStockItemDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.stockItem.update({ where: { id }, data: dto, include: ITEM_INCLUDE });
  }

  async checkOut(dto: CheckOutDto, tenantId: string, userId: string) {
    const items = await this.prisma.stockItem.findMany({
      where: { id: { in: dto.itemIds }, tenantId },
    });

    const notAvailable = items.filter((i) => i.status !== 'AVAILABLE');
    if (notAvailable.length > 0) {
      throw new BadRequestException(`Items not available: ${notAvailable.map((i) => i.serialNumber ?? i.id).join(', ')}`);
    }
    if (items.length !== dto.itemIds.length) {
      throw new BadRequestException('Some items were not found');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.stockItem.updateMany({
        where: { id: { in: dto.itemIds }, tenantId },
        data: { status: StockItemStatus.RENTED, lastMovementAt: now },
      }),
      ...dto.itemIds.map((itemId) =>
        this.prisma.stockMovement.create({
          data: {
            tenantId,
            stockItemId: itemId,
            type: MovementType.CHECK_OUT,
            fromLocationId: items.find((i) => i.id === itemId)?.locationId ?? null,
            userId,
            eventReference: dto.eventReference,
            notes: dto.notes,
          },
        }),
      ),
    ]);

    return this.prisma.stockItem.findMany({ where: { id: { in: dto.itemIds } }, include: ITEM_INCLUDE });
  }

  async checkIn(dto: CheckInDto, tenantId: string, userId: string) {
    const items = await this.prisma.stockItem.findMany({
      where: { id: { in: dto.itemIds }, tenantId },
    });

    const notRented = items.filter((i) => i.status !== 'RENTED');
    if (notRented.length > 0) {
      throw new BadRequestException(`Items not in RENTED status: ${notRented.map((i) => i.serialNumber ?? i.id).join(', ')}`);
    }
    if (items.length !== dto.itemIds.length) {
      throw new BadRequestException('Some items were not found');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.stockItem.updateMany({
        where: { id: { in: dto.itemIds }, tenantId },
        data: {
          status: StockItemStatus.AVAILABLE,
          lastMovementAt: now,
          ...(dto.toLocationId ? { locationId: dto.toLocationId } : {}),
        },
      }),
      ...dto.itemIds.map((itemId) =>
        this.prisma.stockMovement.create({
          data: {
            tenantId,
            stockItemId: itemId,
            type: MovementType.CHECK_IN,
            toLocationId: dto.toLocationId ?? null,
            userId,
            notes: dto.notes,
          },
        }),
      ),
    ]);

    return this.prisma.stockItem.findMany({ where: { id: { in: dto.itemIds } }, include: ITEM_INCLUDE });
  }

  async sendToMaintenance(id: string, tenantId: string, userId: string, dto: MaintenanceDto) {
    const item = await this.findById(id, tenantId);
    await this.prisma.$transaction([
      this.prisma.stockItem.update({ where: { id }, data: { status: StockItemStatus.MAINTENANCE, lastMovementAt: new Date() } }),
      this.prisma.stockMovement.create({
        data: { tenantId, stockItemId: id, type: MovementType.MAINTENANCE_OUT, fromLocationId: item.locationId, userId, notes: dto.notes },
      }),
    ]);
    return this.findById(id, tenantId);
  }

  async returnFromMaintenance(id: string, tenantId: string, userId: string) {
    const item = await this.findById(id, tenantId);
    if (item.status !== 'MAINTENANCE') throw new BadRequestException('Item is not in maintenance');
    await this.prisma.$transaction([
      this.prisma.stockItem.update({ where: { id }, data: { status: StockItemStatus.AVAILABLE, lastMovementAt: new Date() } }),
      this.prisma.stockMovement.create({
        data: { tenantId, stockItemId: id, type: MovementType.MAINTENANCE_IN, toLocationId: item.locationId, userId },
      }),
    ]);
    return this.findById(id, tenantId);
  }

  async markAsLost(id: string, tenantId: string, userId: string, dto: MaintenanceDto) {
    const item = await this.findById(id, tenantId);
    await this.prisma.$transaction([
      this.prisma.stockItem.update({ where: { id }, data: { status: StockItemStatus.LOST, lastMovementAt: new Date() } }),
      this.prisma.stockMovement.create({
        data: { tenantId, stockItemId: id, type: MovementType.LOST, fromLocationId: item.locationId, userId, notes: dto.notes },
      }),
    ]);
    return this.findById(id, tenantId);
  }

  async markAsFound(id: string, tenantId: string, userId: string) {
    const item = await this.findById(id, tenantId);
    if (item.status !== 'LOST') throw new BadRequestException('Item is not marked as lost');
    await this.prisma.$transaction([
      this.prisma.stockItem.update({ where: { id }, data: { status: StockItemStatus.AVAILABLE, lastMovementAt: new Date() } }),
      this.prisma.stockMovement.create({
        data: { tenantId, stockItemId: id, type: MovementType.FOUND, userId },
      }),
    ]);
    return this.findById(id, tenantId);
  }
}
