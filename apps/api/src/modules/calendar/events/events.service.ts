import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

const EVENT_INCLUDE = {
  contact: { select: { id: true, firstName: true, lastName: true, email: true } },
  assignedTo: { select: { id: true, firstName: true, lastName: true } },
};

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, filters: { type?: string; status?: string; dateFrom?: string; dateTo?: string; assignedToId?: string; contactId?: string; page?: string; pageSize?: string }) {
    const page = parseInt(filters.page ?? '1');
    const pageSize = parseInt(filters.pageSize ?? '20');
    const where: any = {
      tenantId,
      ...(filters.type && { type: filters.type as any }),
      ...(filters.status && { status: filters.status as any }),
      ...(filters.assignedToId && { assignedToId: filters.assignedToId }),
      ...(filters.contactId && { contactId: filters.contactId }),
      ...(filters.dateFrom || filters.dateTo) && {
        startDate: {
          ...(filters.dateFrom && { gte: new Date(filters.dateFrom) }),
          ...(filters.dateTo && { lte: new Date(filters.dateTo) }),
        },
      },
    };
    return this.prisma.event.findMany({
      where,
      include: EVENT_INCLUDE,
      orderBy: { startDate: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  findByDateRange(tenantId: string, start: string, end: string) {
    return this.prisma.event.findMany({
      where: {
        tenantId,
        OR: [
          { startDate: { gte: new Date(start), lte: new Date(end) } },
          { endDate: { gte: new Date(start), lte: new Date(end) } },
          { AND: [{ startDate: { lte: new Date(start) } }, { endDate: { gte: new Date(end) } }] },
        ],
      },
      include: EVENT_INCLUDE,
      orderBy: { startDate: 'asc' },
    });
  }

  async findById(id: string, tenantId: string) {
    const ev = await this.prisma.event.findFirst({
      where: { id, tenantId },
      include: {
        ...EVENT_INCLUDE,
        equipment: { include: { stockItem: { include: { product: true } } } },
        boards: { where: { isArchived: false }, include: { _count: { select: { tasks: true } } } },
      },
    });
    if (!ev) throw new NotFoundException('Event not found');
    return ev;
  }

  create(dto: CreateEventDto, tenantId: string, userId: string) {
    return this.prisma.event.create({
      data: {
        tenantId,
        title: dto.title,
        description: dto.description,
        type: (dto.type as any) ?? 'OTHER',
        contactId: dto.contactId,
        quoteId: dto.quoteId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        setupDate: dto.setupDate ? new Date(dto.setupDate) : null,
        teardownDate: dto.teardownDate ? new Date(dto.teardownDate) : null,
        location: dto.location,
        address: dto.address,
        color: dto.color,
        budget: dto.budget,
        notes: dto.notes,
        assignedToId: dto.assignedToId,
        createdById: userId,
      },
      include: EVENT_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateEventDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.type !== undefined && { type: dto.type as any }),
        ...(dto.contactId !== undefined && { contactId: dto.contactId }),
        ...(dto.quoteId !== undefined && { quoteId: dto.quoteId }),
        ...(dto.startDate !== undefined && { startDate: new Date(dto.startDate) }),
        ...(dto.endDate !== undefined && { endDate: new Date(dto.endDate) }),
        ...(dto.setupDate !== undefined && { setupDate: dto.setupDate ? new Date(dto.setupDate) : null }),
        ...(dto.teardownDate !== undefined && { teardownDate: dto.teardownDate ? new Date(dto.teardownDate) : null }),
        ...(dto.location !== undefined && { location: dto.location }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.budget !== undefined && { budget: dto.budget }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.assignedToId !== undefined && { assignedToId: dto.assignedToId }),
      },
      include: EVENT_INCLUDE,
    });
  }

  async updateStatus(id: string, status: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.event.update({ where: { id }, data: { status: status as any } });
  }

  async cancel(id: string, tenantId: string) {
    return this.updateStatus(id, 'CANCELLED', tenantId);
  }

  async getUpcoming(tenantId: string, limit: number) {
    return this.prisma.event.findMany({
      where: {
        tenantId,
        startDate: { gte: new Date() },
        status: { notIn: ['CANCELLED', 'COMPLETED'] },
      },
      include: EVENT_INCLUDE,
      orderBy: { startDate: 'asc' },
      take: limit,
    });
  }

  async getStats(tenantId: string) {
    const events = await this.prisma.event.findMany({ where: { tenantId } });
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const endOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0);

    const byType: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    let thisMonth = 0;
    let nextMonth = 0;

    for (const ev of events) {
      byType[ev.type] = (byType[ev.type] ?? 0) + 1;
      byStatus[ev.status] = (byStatus[ev.status] ?? 0) + 1;
      if (ev.startDate >= startOfThisMonth && ev.startDate <= endOfThisMonth) thisMonth++;
      if (ev.startDate >= startOfNextMonth && ev.startDate <= endOfNextMonth) nextMonth++;
    }

    return { total: events.length, byType, byStatus, thisMonth, nextMonth };
  }
}
