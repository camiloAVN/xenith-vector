import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { TemplatesService } from '../templates/templates.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

@Injectable()
export class CampaignsService {
  constructor(
    private prisma: PrismaService,
    private templates: TemplatesService,
  ) {}

  findAll(tenantId: string, filters: { status?: string }) {
    return this.prisma.emailCampaign.findMany({
      where: {
        tenantId,
        ...(filters.status && { status: filters.status as any }),
      },
      include: { template: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, tenantId: string) {
    const c = await this.prisma.emailCampaign.findFirst({
      where: { id, tenantId },
      include: {
        template: true,
        _count: { select: { logs: true } },
      },
    });
    if (!c) throw new NotFoundException('Campaign not found');
    return c;
  }

  create(dto: CreateCampaignDto, tenantId: string, userId: string) {
    return this.prisma.emailCampaign.create({
      data: {
        tenantId,
        name: dto.name,
        templateId: dto.templateId,
        segmentFilter: (dto.segmentFilter ?? {}) as any,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        createdById: userId,
      },
      include: { template: true },
    });
  }

  async update(id: string, dto: UpdateCampaignDto, tenantId: string) {
    const campaign = await this.findById(id, tenantId);
    if (campaign.status !== 'DRAFT') throw new BadRequestException('Only DRAFT campaigns can be updated');
    return this.prisma.emailCampaign.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.templateId !== undefined && { templateId: dto.templateId }),
        ...(dto.segmentFilter !== undefined && { segmentFilter: dto.segmentFilter as any }),
        ...(dto.scheduledAt !== undefined && { scheduledAt: new Date(dto.scheduledAt) }),
      },
      include: { template: true },
    });
  }

  async getRecipientCount(segmentFilter: Record<string, unknown>, tenantId: string) {
    const where: any = { tenantId, isActive: true, email: { not: null } };
    if (segmentFilter.tags && Array.isArray(segmentFilter.tags) && segmentFilter.tags.length > 0) {
      // JSON array contains filter - check if any tag matches
      where.tags = { array_contains: segmentFilter.tags };
    }
    if (segmentFilter.source) {
      where.source = segmentFilter.source as string;
    }
    const count = await this.prisma.contact.count({ where });
    return { count };
  }

  async send(id: string, tenantId: string) {
    const campaign = await this.findById(id, tenantId);
    if (campaign.status !== 'DRAFT' && campaign.status !== 'SCHEDULED') {
      throw new BadRequestException('Campaign cannot be sent in its current status');
    }
    const template = await this.templates.findById(campaign.templateId, tenantId);

    // Get recipients
    const filter = campaign.segmentFilter as Record<string, unknown>;
    const where: any = { tenantId, isActive: true, email: { not: null } };
    if (filter.source) where.source = filter.source as string;

    const contacts = await this.prisma.contact.findMany({ where });

    await this.prisma.emailCampaign.update({ where: { id }, data: { status: 'SENDING' } });

    // Create logs
    const logs = await Promise.all(
      contacts.map((contact) =>
        this.prisma.emailLog.create({
          data: {
            tenantId,
            campaignId: id,
            contactId: contact.id,
            to: contact.email!,
            subject: this.templates.renderTemplate(template.subject, {
              firstName: contact.firstName,
              lastName: contact.lastName,
            }),
            status: 'SENT',
            sentAt: new Date(),
          },
        }),
      ),
    );

    console.log(`[EMAIL] Campaign "${campaign.name}" sent to ${logs.length} recipients`);

    return this.prisma.emailCampaign.update({
      where: { id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        totalRecipients: logs.length,
        sentCount: logs.length,
      },
      include: { template: true },
    });
  }

  async cancel(id: string, tenantId: string) {
    const campaign = await this.findById(id, tenantId);
    if (campaign.status === 'SENT') throw new BadRequestException('Cannot cancel a sent campaign');
    return this.prisma.emailCampaign.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  async getStats(campaignId: string, tenantId: string) {
    const campaign = await this.findById(campaignId, tenantId);
    const total = campaign.totalRecipients || 1;
    return {
      totalRecipients: campaign.totalRecipients,
      sentCount: campaign.sentCount,
      openedCount: campaign.openedCount,
      sentRate: Math.round((campaign.sentCount / total) * 100),
      openRate: Math.round((campaign.openedCount / total) * 100),
    };
  }
}
