import { Injectable, NotFoundException } from '@nestjs/common';
import { ContactSource } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

interface FindAllFilters {
  search?: string;
  companyId?: string;
  source?: ContactSource;
  isActive?: string;
  page?: number;
  pageSize?: number;
}

const CONTACT_INCLUDE = {
  company: { select: { id: true, name: true, industry: true } },
} as const;

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, { search, companyId, source, isActive, page = 1, pageSize = 20 }: FindAllFilters) {
    const where: Record<string, unknown> = {
      tenantId,
      isActive: isActive === 'false' ? false : true,
      ...(companyId ? { companyId } : {}),
      ...(source ? { source } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.contact.findMany({
        where,
        include: CONTACT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.contact.count({ where }),
    ]);

    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const contact = await this.prisma.contact.findFirst({
      where: { id, tenantId },
      include: {
        company: true,
        activities: {
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        leads: {
          select: { id: true, title: true, stage: true, estimatedValue: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!contact) throw new NotFoundException('Contacto no encontrado');
    return contact;
  }

  async create(dto: CreateContactDto, tenantId: string) {
    return this.prisma.contact.create({
      data: { ...dto, tenantId, tags: dto.tags ?? [] },
      include: CONTACT_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateContactDto, tenantId: string) {
    await this.assertExists(id, tenantId);
    return this.prisma.contact.update({
      where: { id },
      data: dto,
      include: CONTACT_INCLUDE,
    });
  }

  async deactivate(id: string, tenantId: string) {
    await this.assertExists(id, tenantId);
    return this.prisma.contact.update({ where: { id }, data: { isActive: false } });
  }

  private async assertExists(id: string, tenantId: string) {
    const contact = await this.prisma.contact.findFirst({ where: { id, tenantId } });
    if (!contact) throw new NotFoundException('Contacto no encontrado');
    return contact;
  }
}
