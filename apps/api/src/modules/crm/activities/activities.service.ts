import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';

const ACTIVITY_INCLUDE = {
  user: { select: { id: true, firstName: true, lastName: true } },
} as const;

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  findByContact(contactId: string, tenantId: string) {
    return this.prisma.activity.findMany({
      where: { contactId, tenantId },
      include: ACTIVITY_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findByLead(leadId: string, tenantId: string) {
    return this.prisma.activity.findMany({
      where: { leadId, tenantId },
      include: ACTIVITY_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findRecent(tenantId: string, limit = 20) {
    return this.prisma.activity.findMany({
      where: { tenantId },
      include: { ...ACTIVITY_INCLUDE, contact: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async create(dto: CreateActivityDto, tenantId: string, userId: string) {
    const { scheduledAt, ...rest } = dto;
    return this.prisma.activity.create({
      data: {
        ...rest,
        tenantId,
        userId,
        ...(scheduledAt ? { scheduledAt: new Date(scheduledAt) } : {}),
      },
      include: ACTIVITY_INCLUDE,
    });
  }

  async complete(id: string, tenantId: string) {
    const activity = await this.prisma.activity.findFirst({ where: { id, tenantId } });
    if (!activity) throw new NotFoundException('Actividad no encontrada');
    return this.prisma.activity.update({ where: { id }, data: { completedAt: new Date() } });
  }
}
