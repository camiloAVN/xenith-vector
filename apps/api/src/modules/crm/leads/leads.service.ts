import { Injectable, NotFoundException } from '@nestjs/common';
import { LeadStage } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

interface FindAllFilters {
  stage?: LeadStage;
  assignedToId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

const LEAD_INCLUDE = {
  contact: { select: { id: true, firstName: true, lastName: true, email: true, company: { select: { id: true, name: true } } } },
  assignedTo: { select: { id: true, firstName: true, lastName: true } },
} as const;

const ALL_STAGES: LeadStage[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, { stage, assignedToId, search, page = 1, pageSize = 20 }: FindAllFilters) {
    const where: Record<string, unknown> = {
      tenantId,
      ...(stage ? { stage } : {}),
      ...(assignedToId ? { assignedToId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { contact: { firstName: { contains: search, mode: 'insensitive' } } },
              { contact: { lastName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        include: LEAD_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findByStage(tenantId: string): Promise<Record<string, unknown[]>> {
    const leads = await this.prisma.lead.findMany({
      where: { tenantId },
      include: LEAD_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    const grouped: Record<string, unknown[]> = Object.fromEntries(ALL_STAGES.map((s) => [s, []]));
    for (const lead of leads) {
      grouped[lead.stage].push(lead);
    }
    return grouped;
  }

  async findById(id: string, tenantId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, tenantId },
      include: {
        ...LEAD_INCLUDE,
        activities: {
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });
    if (!lead) throw new NotFoundException('Lead no encontrado');
    return lead;
  }

  async create(dto: CreateLeadDto, tenantId: string) {
    const { expectedCloseDate, ...rest } = dto;
    return this.prisma.lead.create({
      data: {
        ...rest,
        tenantId,
        ...(expectedCloseDate ? { expectedCloseDate: new Date(expectedCloseDate) } : {}),
      },
      include: LEAD_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateLeadDto, tenantId: string) {
    await this.assertExists(id, tenantId);
    return this.prisma.lead.update({ where: { id }, data: dto, include: LEAD_INCLUDE });
  }

  async updateStage(id: string, stage: LeadStage, tenantId: string, lostReason?: string) {
    await this.assertExists(id, tenantId);
    return this.prisma.lead.update({
      where: { id },
      data: {
        stage,
        ...(stage === 'WON' ? { wonAt: new Date() } : {}),
        ...(stage === 'LOST' ? { lostAt: new Date(), lostReason: lostReason ?? null } : {}),
      },
      include: LEAD_INCLUDE,
    });
  }

  async getStats(tenantId: string) {
    const leads = await this.prisma.lead.findMany({ where: { tenantId } });
    const byStage = Object.fromEntries(ALL_STAGES.map((s) => [s, 0]));
    let pipelineValue = 0;

    for (const lead of leads) {
      byStage[lead.stage]++;
      if (['PROPOSAL', 'NEGOTIATION'].includes(lead.stage) && lead.estimatedValue) {
        pipelineValue += Number(lead.estimatedValue);
      }
    }

    const closed = (byStage['WON'] ?? 0) + (byStage['LOST'] ?? 0);
    const conversionRate = closed > 0 ? Math.round(((byStage['WON'] ?? 0) / closed) * 100) : 0;

    return { total: leads.length, byStage, pipelineValue, conversionRate };
  }

  private async assertExists(id: string, tenantId: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, tenantId } });
    if (!lead) throw new NotFoundException('Lead no encontrado');
    return lead;
  }
}
