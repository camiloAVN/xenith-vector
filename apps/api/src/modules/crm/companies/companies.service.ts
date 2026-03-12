import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

interface FindAllFilters {
  search?: string;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, { search, page = 1, pageSize = 20 }: FindAllFilters) {
    const where = {
      tenantId,
      ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        include: { _count: { select: { contacts: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.company.count({ where }),
    ]);
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const company = await this.prisma.company.findFirst({
      where: { id, tenantId },
      include: { contacts: { where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 20 }, _count: { select: { contacts: true } } },
    });
    if (!company) throw new NotFoundException('Empresa no encontrada');
    return company;
  }

  async create(dto: CreateCompanyDto, tenantId: string) {
    return this.prisma.company.create({ data: { ...dto, tenantId } });
  }

  async update(id: string, dto: UpdateCompanyDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.company.update({ where: { id }, data: dto });
  }

  async delete(id: string, tenantId: string) {
    const company = await this.findById(id, tenantId);
    if ((company._count?.contacts ?? 0) > 0) {
      throw new BadRequestException('No puedes eliminar una empresa con contactos asociados');
    }
    return this.prisma.company.delete({ where: { id } });
  }
}
