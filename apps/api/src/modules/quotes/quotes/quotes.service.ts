import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateQuoteDto, CreateQuoteItemDto } from './dto/create-quote.dto';
import { UpdateQuoteDto } from './dto/update-quote.dto';
import { AddQuoteItemDto } from './dto/add-quote-item.dto';
import { Prisma, QuoteStatus } from '@prisma/client';

const QUOTE_INCLUDE = {
  contact: { include: { company: true } },
  createdBy: { select: { firstName: true, lastName: true } },
  project: { select: { id: true, title: true } },
  items: {
    include: {
      product: true,
      vendor: { select: { id: true, businessName: true, tradeName: true } },
      vendorService: { select: { id: true, name: true, category: true } },
    },
    orderBy: { sortOrder: 'asc' as const },
  },
  _count: { select: { items: true } },
} satisfies Prisma.QuoteInclude;

@Injectable()
export class QuotesService {
  constructor(private readonly prisma: PrismaService) {}

  private async nextNumber(tenantId: string): Promise<string> {
    const seq = await this.prisma.quoteSequence.upsert({
      where: { tenantId_prefix: { tenantId, prefix: 'COT' } },
      create: { tenantId, prefix: 'COT', lastNumber: 1 },
      update: { lastNumber: { increment: 1 } },
    });
    return `COT-${String(seq.lastNumber).padStart(3, '0')}`;
  }

  private calcItemTotal(quantity: number, unitPrice: number, days: number | null, discount: number): number {
    const base = quantity * unitPrice * (days ?? 1);
    return base * (1 - discount / 100);
  }

  private async recalculate(quoteId: string): Promise<void> {
    const items = await this.prisma.quoteItem.findMany({ where: { quoteId } });
    const subtotal = items.reduce((s, i) => s + Number(i.total), 0);
    const quote = await this.prisma.quote.findUniqueOrThrow({ where: { id: quoteId }, select: { discountPercent: true, taxPercent: true } });
    const discountPct = Number(quote.discountPercent);
    const taxPct = Number(quote.taxPercent);
    const discountAmount = subtotal * discountPct / 100;
    const taxAmount = (subtotal - discountAmount) * taxPct / 100;
    const total = subtotal - discountAmount + taxAmount;
    await this.prisma.quote.update({
      where: { id: quoteId },
      data: { subtotal, discountAmount, taxAmount, total },
    });
  }

  async findAll(tenantId: string, filters: { status?: string; contactId?: string; search?: string; page?: string; pageSize?: string }) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.QuoteWhereInput = {
      tenantId,
      ...(filters.status ? { status: filters.status as QuoteStatus } : {}),
      ...(filters.contactId ? { contactId: filters.contactId } : {}),
      ...(filters.search
        ? { OR: [{ number: { contains: filters.search, mode: 'insensitive' } }, { title: { contains: filters.search, mode: 'insensitive' } }] }
        : {}),
    };

    const [total, quotes] = await Promise.all([
      this.prisma.quote.count({ where }),
      this.prisma.quote.findMany({ where, include: QUOTE_INCLUDE, orderBy: { createdAt: 'desc' }, skip, take: pageSize }),
    ]);

    return { data: quotes, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const q = await this.prisma.quote.findFirst({ where: { id, tenantId }, include: QUOTE_INCLUDE });
    if (!q) throw new NotFoundException('Quote not found');
    return q;
  }

  async create(dto: CreateQuoteDto, tenantId: string, userId: string) {
    const number = await this.nextNumber(tenantId);
    const quote = await this.prisma.quote.create({
      data: {
        tenantId,
        number,
        contactId: dto.contactId,
        dealId: dto.dealId,
        projectId: dto.projectId,
        title: dto.title,
        eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
        eventLocation: dto.eventLocation,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
        notes: dto.notes,
        internalNotes: dto.internalNotes,
        discountPercent: dto.discountPercent ?? 0,
        taxPercent: dto.taxPercent ?? 19,
        createdById: userId,
      },
    });

    if (dto.items && dto.items.length > 0) {
      await Promise.all(dto.items.map((item, i) => this.addItemInternal(quote.id, item, tenantId, i)));
      await this.recalculate(quote.id);
    }

    return this.findById(quote.id, tenantId);
  }

  private async addItemInternal(quoteId: string, dto: CreateQuoteItemDto, tenantId: string, sortOrder = 0) {
    const total = this.calcItemTotal(dto.quantity, dto.unitPrice, dto.days ?? null, dto.discount ?? 0);
    return this.prisma.quoteItem.create({
      data: {
        tenantId,
        quoteId,
        type: dto.type,
        productId: dto.productId,
        vendorServiceId: dto.vendorServiceId,
        vendorId: dto.vendorId,
        description: dto.description,
        quantity: dto.quantity,
        days: dto.days,
        unitPrice: dto.unitPrice,
        discount: dto.discount ?? 0,
        total,
        sortOrder,
      },
    });
  }

  async update(id: string, dto: UpdateQuoteDto, tenantId: string) {
    const q = await this.findById(id, tenantId);
    if (q.status !== QuoteStatus.DRAFT && q.status !== QuoteStatus.REJECTED) {
      throw new BadRequestException('Can only edit DRAFT or REJECTED quotes');
    }
    const data: Prisma.QuoteUpdateInput = { ...dto };
    if (dto.eventDate) data.eventDate = new Date(dto.eventDate);
    if (dto.validUntil) data.validUntil = new Date(dto.validUntil);
    if (q.status === QuoteStatus.REJECTED) {
      data.status = QuoteStatus.DRAFT;
      data.rejectedAt = null;
      data.rejectionReason = null;
    }
    await this.prisma.quote.update({ where: { id }, data });
    if (dto.discountPercent !== undefined || dto.taxPercent !== undefined) {
      await this.recalculate(id);
    }
    return this.findById(id, tenantId);
  }

  async remove(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    await this.prisma.quoteItem.deleteMany({ where: { quoteId: id } });
    await this.prisma.quote.delete({ where: { id } });
  }

  async addItem(quoteId: string, dto: AddQuoteItemDto, tenantId: string) {
    await this.findById(quoteId, tenantId);
    const count = await this.prisma.quoteItem.count({ where: { quoteId } });
    await this.addItemInternal(quoteId, dto as unknown as CreateQuoteItemDto, tenantId, count);
    await this.recalculate(quoteId);
    return this.findById(quoteId, tenantId);
  }

  async updateItem(quoteId: string, itemId: string, dto: Partial<AddQuoteItemDto>, tenantId: string) {
    await this.findById(quoteId, tenantId);
    const item = await this.prisma.quoteItem.findFirst({ where: { id: itemId, quoteId } });
    if (!item) throw new NotFoundException('Quote item not found');
    const quantity = dto.quantity ?? item.quantity;
    const unitPrice = dto.unitPrice ?? Number(item.unitPrice);
    const days = dto.days !== undefined ? dto.days : item.days;
    const discount = dto.discount !== undefined ? dto.discount : Number(item.discount);
    const total = this.calcItemTotal(quantity, unitPrice, days ?? null, discount);
    await this.prisma.quoteItem.update({
      where: { id: itemId },
      data: { ...dto, total },
    });
    await this.recalculate(quoteId);
    return this.findById(quoteId, tenantId);
  }

  async removeItem(quoteId: string, itemId: string, tenantId: string) {
    await this.findById(quoteId, tenantId);
    const item = await this.prisma.quoteItem.findFirst({ where: { id: itemId, quoteId } });
    if (!item) throw new NotFoundException('Quote item not found');
    await this.prisma.quoteItem.delete({ where: { id: itemId } });
    await this.recalculate(quoteId);
    return this.findById(quoteId, tenantId);
  }

  async reorderItems(quoteId: string, itemIds: string[], tenantId: string) {
    await this.findById(quoteId, tenantId);
    await Promise.all(itemIds.map((id, i) => this.prisma.quoteItem.updateMany({ where: { id, quoteId }, data: { sortOrder: i } })));
    return this.findById(quoteId, tenantId);
  }

  async addPackage(quoteId: string, packageId: string, tenantId: string) {
    const quote = await this.findById(quoteId, tenantId);
    if (quote.status !== QuoteStatus.DRAFT && quote.status !== QuoteStatus.REJECTED) {
      throw new BadRequestException('Can only edit DRAFT or REJECTED quotes');
    }

    const pkg = await this.prisma.package.findFirst({
      where: { id: packageId, tenantId, isActive: true },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!pkg) throw new NotFoundException('Package not found');

    const lastItem = await this.prisma.quoteItem.findFirst({
      where: { quoteId },
      orderBy: { sortOrder: 'desc' },
    });
    const baseOrder = lastItem ? lastItem.sortOrder + 1 : 0;

    for (let idx = 0; idx < pkg.items.length; idx++) {
      const item = pkg.items[idx];
      const quoteItemType = item.type === 'PRODUCT' ? 'RENTAL' : 'SERVICE';
      const total = this.calcItemTotal(item.quantity, Number(item.unitPrice), item.days ?? null, 0);
      await this.prisma.quoteItem.create({
        data: {
          tenantId,
          quoteId,
          type: quoteItemType as any,
          productId: item.type === 'PRODUCT' ? (item.productId ?? undefined) : undefined,
          description: item.description,
          quantity: item.quantity,
          days: item.days ?? undefined,
          unitPrice: item.unitPrice,
          discount: 0,
          total,
          sortOrder: baseOrder + idx,
        },
      });
    }

    await this.recalculate(quoteId);
    return this.findById(quoteId, tenantId);
  }

  async send(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.quote.update({ where: { id }, data: { status: QuoteStatus.SENT, sentAt: new Date() }, include: QUOTE_INCLUDE });
  }

  async accept(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.quote.update({ where: { id }, data: { status: QuoteStatus.ACCEPTED, acceptedAt: new Date() }, include: QUOTE_INCLUDE });
  }

  async reject(id: string, tenantId: string, reason?: string) {
    await this.findById(id, tenantId);
    return this.prisma.quote.update({
      where: { id },
      data: { status: QuoteStatus.REJECTED, rejectedAt: new Date(), rejectionReason: reason },
      include: QUOTE_INCLUDE,
    });
  }

  async duplicate(id: string, tenantId: string, userId: string) {
    const original = await this.findById(id, tenantId);
    const number = await this.nextNumber(tenantId);
    const newQuote = await this.prisma.quote.create({
      data: {
        tenantId,
        number,
        contactId: original.contactId,
        dealId: original.dealId,
        title: `Copia de ${original.title}`,
        status: QuoteStatus.DRAFT,
        eventDate: original.eventDate,
        eventLocation: original.eventLocation,
        validUntil: original.validUntil,
        notes: original.notes,
        internalNotes: original.internalNotes,
        discountPercent: original.discountPercent,
        taxPercent: original.taxPercent,
        createdById: userId,
      },
    });
    const items = await this.prisma.quoteItem.findMany({ where: { quoteId: id }, orderBy: { sortOrder: 'asc' } });
    await Promise.all(items.map((item) =>
      this.prisma.quoteItem.create({
        data: {
          tenantId,
          quoteId: newQuote.id,
          type: item.type,
          productId: item.productId,
          description: item.description,
          quantity: item.quantity,
          days: item.days,
          unitPrice: item.unitPrice,
          discount: item.discount,
          total: item.total,
          sortOrder: item.sortOrder,
        },
      }),
    ));
    await this.recalculate(newQuote.id);
    return this.findById(newQuote.id, tenantId);
  }

  async getStats(tenantId: string) {
    const all = await this.prisma.quote.findMany({
      where: { tenantId },
      select: { status: true, total: true },
    });
    const totalQuotes = all.length;
    const draftCount = all.filter((q) => q.status === 'DRAFT').length;
    const sentCount = all.filter((q) => q.status === 'SENT').length;
    const acceptedCount = all.filter((q) => q.status === 'ACCEPTED').length;
    const rejectedCount = all.filter((q) => q.status === 'REJECTED').length;
    const totalAcceptedValue = all.filter((q) => q.status === 'ACCEPTED').reduce((s, q) => s + Number(q.total), 0);
    const averageQuoteValue = totalQuotes > 0 ? all.reduce((s, q) => s + Number(q.total), 0) / totalQuotes : 0;
    const conversionRate = totalQuotes > 0 ? (acceptedCount / totalQuotes) * 100 : 0;
    return { totalQuotes, draftCount, sentCount, acceptedCount, rejectedCount, totalAcceptedValue, averageQuoteValue, conversionRate };
  }

  async checkProductAvailability(tenantId: string, productId: string, quantity: number) {
    const availableCount = await this.prisma.stockItem.count({
      where: { tenantId, productId, status: 'AVAILABLE' },
    }).catch(() => -1);
    if (availableCount === -1) return { available: 0, requested: quantity, isAvailable: true };
    return { available: availableCount, requested: quantity, isAvailable: availableCount >= quantity };
  }
}
