import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreatePackageDto, CreatePackageItemDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { Prisma } from '@prisma/client';

const PACKAGE_INCLUDE = {
  createdBy: { select: { id: true, firstName: true, lastName: true } },
  items: {
    include: {
      product: { select: { id: true, name: true, sku: true, dailyRentalPrice: true } },
      service: { select: { id: true, name: true, category: true } },
    },
    orderBy: { sortOrder: 'asc' as const },
  },
  _count: { select: { items: true } },
} satisfies Prisma.PackageInclude;

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, filters: { search?: string; isActive?: string; page?: string; pageSize?: string }) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.PackageWhereInput = {
      tenantId,
      ...(filters.isActive !== undefined ? { isActive: filters.isActive === 'true' } : {}),
      ...(filters.search
        ? { OR: [{ name: { contains: filters.search, mode: 'insensitive' } }, { description: { contains: filters.search, mode: 'insensitive' } }] }
        : {}),
    };

    const [total, packages] = await Promise.all([
      this.prisma.package.count({ where }),
      this.prisma.package.findMany({
        where,
        include: PACKAGE_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return { data: packages, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const pkg = await this.prisma.package.findFirst({ where: { id, tenantId }, include: PACKAGE_INCLUDE });
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  async getStats(tenantId: string) {
    const [total, active] = await Promise.all([
      this.prisma.package.count({ where: { tenantId } }),
      this.prisma.package.count({ where: { tenantId, isActive: true } }),
    ]);
    return { total, active };
  }

  async create(dto: CreatePackageDto, tenantId: string, userId: string) {
    return this.prisma.package.create({
      data: {
        tenantId,
        name: dto.name,
        description: dto.description,
        notes: dto.notes,
        isActive: dto.isActive ?? true,
        createdById: userId,
        items: dto.items
          ? {
              create: dto.items.map((item, idx) => ({
                tenantId,
                type: item.type,
                productId: item.productId,
                serviceId: item.serviceId,
                description: item.description,
                quantity: item.quantity,
                days: item.days,
                unitPrice: item.unitPrice,
                sortOrder: item.sortOrder ?? idx,
              })),
            }
          : undefined,
      },
      include: PACKAGE_INCLUDE,
    });
  }

  async update(id: string, dto: UpdatePackageDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.package.update({
      where: { id },
      data: { ...dto },
      include: PACKAGE_INCLUDE,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    await this.prisma.package.delete({ where: { id } });
    return { id };
  }

  async addItem(packageId: string, dto: CreatePackageItemDto, tenantId: string) {
    await this.findById(packageId, tenantId);
    const lastItem = await this.prisma.packageItem.findFirst({
      where: { packageId },
      orderBy: { sortOrder: 'desc' },
    });
    const sortOrder = dto.sortOrder ?? (lastItem ? lastItem.sortOrder + 1 : 0);

    return this.prisma.packageItem.create({
      data: {
        packageId,
        tenantId,
        type: dto.type,
        productId: dto.productId,
        serviceId: dto.serviceId,
        description: dto.description,
        quantity: dto.quantity,
        days: dto.days,
        unitPrice: dto.unitPrice,
        sortOrder,
      },
      include: {
        product: { select: { id: true, name: true, sku: true, dailyRentalPrice: true } },
        service: { select: { id: true, name: true, category: true } },
      },
    });
  }

  async updateItem(packageId: string, itemId: string, dto: Partial<CreatePackageItemDto>, tenantId: string) {
    await this.findById(packageId, tenantId);
    const item = await this.prisma.packageItem.findFirst({ where: { id: itemId, packageId } });
    if (!item) throw new NotFoundException('Package item not found');

    return this.prisma.packageItem.update({
      where: { id: itemId },
      data: { ...dto },
      include: {
        product: { select: { id: true, name: true, sku: true, dailyRentalPrice: true } },
        service: { select: { id: true, name: true, category: true } },
      },
    });
  }

  async removeItem(packageId: string, itemId: string, tenantId: string) {
    await this.findById(packageId, tenantId);
    const item = await this.prisma.packageItem.findFirst({ where: { id: itemId, packageId } });
    if (!item) throw new NotFoundException('Package item not found');
    await this.prisma.packageItem.delete({ where: { id: itemId } });
    return { id: itemId };
  }
}
