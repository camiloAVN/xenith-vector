import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    tenantId: string,
    filters: { search?: string; category?: string; isActive?: string; page?: string },
  ) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = 20;
    const skip = (page - 1) * pageSize;
    const where: Record<string, unknown> = { tenantId };
    if (filters.category) where.category = filters.category;
    if (filters.isActive !== undefined) where.isActive = filters.isActive === 'true';
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    const [total, data] = await Promise.all([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip,
        take: pageSize,
      }),
    ]);
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const svc = await this.prisma.service.findFirst({ where: { id, tenantId } });
    if (!svc) throw new NotFoundException('Service not found');
    return svc;
  }

  async create(dto: CreateServiceDto, tenantId: string) {
    return this.prisma.service.create({
      data: { ...dto, tenantId, unitPrice: dto.unitPrice ?? 0 },
    });
  }

  async update(id: string, dto: UpdateServiceDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.service.update({ where: { id }, data: dto });
  }

  async toggleActive(id: string, tenantId: string) {
    const svc = await this.findById(id, tenantId);
    return this.prisma.service.update({ where: { id }, data: { isActive: !svc.isActive } });
  }

  async remove(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.service.delete({ where: { id } });
  }

  async getStats(tenantId: string) {
    const all = await this.prisma.service.findMany({
      where: { tenantId },
      select: { category: true, isActive: true },
    });
    const total = all.length;
    const active = all.filter((s) => s.isActive).length;
    const byCategory = all.reduce(
      (acc, s) => {
        acc[s.category] = (acc[s.category] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );
    return { total, active, inactive: total - active, byCategory };
  }
}
