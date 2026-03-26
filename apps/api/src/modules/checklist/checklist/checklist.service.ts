import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { Prisma } from '@prisma/client';

const CHECKLIST_INCLUDE = {
  quote: { select: { id: true, number: true, title: true } },
  project: { select: { id: true, title: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true } },
  items: { orderBy: { sortOrder: 'asc' as const } },
  _count: { select: { items: true } },
} satisfies Prisma.ChecklistInclude;

@Injectable()
export class ChecklistService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: string, filters: { projectId?: string; page?: string; pageSize?: string }) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.ChecklistWhereInput = {
      tenantId,
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
    };

    const [total, checklists] = await Promise.all([
      this.prisma.checklist.count({ where }),
      this.prisma.checklist.findMany({
        where,
        include: CHECKLIST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return { data: checklists, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const cl = await this.prisma.checklist.findFirst({ where: { id, tenantId }, include: CHECKLIST_INCLUDE });
    if (!cl) throw new NotFoundException('Checklist not found');
    return cl;
  }

  async findByQuote(quoteId: string, tenantId: string) {
    return this.prisma.checklist.findFirst({ where: { quoteId, tenantId }, include: CHECKLIST_INCLUDE });
  }

  async createFromQuote(quoteId: string, tenantId: string, userId: string, notes?: string) {
    // Fetch the quote with its items and project
    const quote = await this.prisma.quote.findFirst({
      where: { id: quoteId, tenantId },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        project: { select: { id: true, title: true } },
      },
    });
    if (!quote) throw new NotFoundException('Quote not found');

    // Upsert: delete existing items if checklist already exists
    const existing = await this.prisma.checklist.findUnique({ where: { quoteId } });
    if (existing) {
      await this.prisma.checklistItem.deleteMany({ where: { checklistId: existing.id } });
      const updated = await this.prisma.checklist.update({
        where: { id: existing.id },
        data: {
          title: quote.title,
          projectId: quote.projectId ?? undefined,
          eventDate: quote.eventDate ?? undefined,
          eventLocation: quote.eventLocation ?? undefined,
          notes: notes ?? existing.notes,
          items: {
            create: quote.items.map((item, idx) => ({
              tenantId,
              type: item.type,
              description: item.description,
              quantity: item.quantity,
              days: item.days ?? undefined,
              sortOrder: item.sortOrder ?? idx,
              isChecked: false,
            })),
          },
        },
        include: CHECKLIST_INCLUDE,
      });
      return updated;
    }

    return this.prisma.checklist.create({
      data: {
        tenantId,
        quoteId,
        projectId: quote.projectId ?? undefined,
        title: quote.title,
        eventDate: quote.eventDate ?? undefined,
        eventLocation: quote.eventLocation ?? undefined,
        notes,
        createdById: userId,
        items: {
          create: quote.items.map((item, idx) => ({
            tenantId,
            type: item.type,
            description: item.description,
            quantity: item.quantity,
            days: item.days ?? undefined,
            sortOrder: item.sortOrder ?? idx,
            isChecked: false,
          })),
        },
      },
      include: CHECKLIST_INCLUDE,
    });
  }

  async toggleItem(checklistId: string, itemId: string, isChecked: boolean, tenantId: string) {
    const cl = await this.findById(checklistId, tenantId);
    const item = cl.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Checklist item not found');
    return this.prisma.checklistItem.update({ where: { id: itemId }, data: { isChecked } });
  }

  async remove(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    await this.prisma.checklist.delete({ where: { id } });
    return { id };
  }
}
