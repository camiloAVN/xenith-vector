import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { InvoiceStatus, Prisma } from '@prisma/client';

const INVOICE_INCLUDE = {
  contact: { include: { company: true } },
  createdBy: { select: { firstName: true, lastName: true } },
  items: { orderBy: { sortOrder: 'asc' as const } },
  payments: { orderBy: { paidAt: 'desc' as const } },
  quote: { select: { number: true, title: true } },
} satisfies Prisma.InvoiceInclude;

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  private async nextNumber(tenantId: string): Promise<string> {
    const seq = await this.prisma.invoiceSequence.upsert({
      where: { tenantId_prefix: { tenantId, prefix: 'FAC' } },
      create: { tenantId, prefix: 'FAC', lastNumber: 1 },
      update: { lastNumber: { increment: 1 } },
    });
    return `FAC-${String(seq.lastNumber).padStart(3, '0')}`;
  }

  async findAll(tenantId: string, filters: { status?: string; contactId?: string; search?: string; overdue?: string; page?: string; pageSize?: string }) {
    const page = Math.max(1, parseInt(filters.page ?? '1'));
    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize ?? '20')));
    const skip = (page - 1) * pageSize;

    const where: Prisma.InvoiceWhereInput = {
      tenantId,
      ...(filters.status ? { status: filters.status as InvoiceStatus } : {}),
      ...(filters.contactId ? { contactId: filters.contactId } : {}),
      ...(filters.overdue === 'true' ? { status: InvoiceStatus.OVERDUE } : {}),
      ...(filters.search ? { number: { contains: filters.search, mode: 'insensitive' as const } } : {}),
    };

    const [total, invoices] = await Promise.all([
      this.prisma.invoice.count({ where }),
      this.prisma.invoice.findMany({ where, include: INVOICE_INCLUDE, orderBy: { createdAt: 'desc' }, skip, take: pageSize }),
    ]);

    return { data: invoices, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
  }

  async findById(id: string, tenantId: string) {
    const inv = await this.prisma.invoice.findFirst({ where: { id, tenantId }, include: INVOICE_INCLUDE });
    if (!inv) throw new NotFoundException('Invoice not found');
    return inv;
  }

  async createFromQuote(quoteId: string, tenantId: string, userId: string) {
    const quote = await this.prisma.quote.findFirst({
      where: { id: quoteId, tenantId },
      include: { items: { include: { product: true } } },
    });
    if (!quote) throw new NotFoundException('Quote not found');
    if (quote.status !== 'ACCEPTED') throw new BadRequestException('Quote must be ACCEPTED to create an invoice');

    const existing = await this.prisma.invoice.findFirst({ where: { quoteId } });
    if (existing) throw new BadRequestException('Invoice already exists for this quote');

    const number = await this.nextNumber(tenantId);
    const issueDate = new Date();
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + 30);

    const invoice = await this.prisma.invoice.create({
      data: {
        tenantId,
        number,
        quoteId,
        contactId: quote.contactId,
        status: InvoiceStatus.SENT,
        issueDate,
        dueDate,
        subtotal: quote.subtotal,
        discountAmount: quote.discountAmount,
        taxPercent: quote.taxPercent,
        taxAmount: quote.taxAmount,
        total: quote.total,
        notes: quote.notes,
        createdById: userId,
      },
    });

    await Promise.all(quote.items.map((item, i) =>
      this.prisma.invoiceItem.create({
        data: {
          tenantId,
          invoiceId: invoice.id,
          description: item.description,
          quantity: item.quantity * (item.days ?? 1),
          unitPrice: item.unitPrice,
          total: item.total,
          sortOrder: i,
        },
      }),
    ));

    return this.findById(invoice.id, tenantId);
  }

  async createManual(dto: CreateInvoiceDto, tenantId: string, userId: string) {
    const number = await this.nextNumber(tenantId);
    const issueDate = dto.issueDate ? new Date(dto.issueDate) : new Date();
    const subtotal = dto.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const taxPct = dto.taxPercent ?? 19;
    const taxAmount = subtotal * taxPct / 100;
    const total = subtotal + taxAmount;

    const invoice = await this.prisma.invoice.create({
      data: {
        tenantId,
        number,
        contactId: dto.contactId,
        status: InvoiceStatus.DRAFT,
        issueDate,
        dueDate: new Date(dto.dueDate),
        subtotal,
        taxPercent: taxPct,
        taxAmount,
        total,
        notes: dto.notes,
        createdById: userId,
      },
    });

    await Promise.all(dto.items.map((item, i) =>
      this.prisma.invoiceItem.create({
        data: {
          tenantId,
          invoiceId: invoice.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.quantity * item.unitPrice,
          sortOrder: i,
        },
      }),
    ));

    return this.findById(invoice.id, tenantId);
  }

  async recordPayment(invoiceId: string, dto: RecordPaymentDto, tenantId: string, userId: string) {
    const invoice = await this.findById(invoiceId, tenantId);
    if (invoice.status === InvoiceStatus.CANCELLED) throw new BadRequestException('Cannot record payment for cancelled invoice');
    if (invoice.status === InvoiceStatus.PAID) throw new BadRequestException('Invoice is already fully paid');

    await this.prisma.payment.create({
      data: {
        tenantId,
        invoiceId,
        amount: dto.amount,
        method: dto.method,
        reference: dto.reference,
        notes: dto.notes,
        paidAt: new Date(dto.paidAt),
        createdById: userId,
      },
    });

    const newPaidAmount = Number(invoice.paidAmount) + dto.amount;
    const newStatus = newPaidAmount >= Number(invoice.total) ? InvoiceStatus.PAID
      : newPaidAmount > 0 ? InvoiceStatus.PARTIALLY_PAID
      : invoice.status;

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { paidAmount: newPaidAmount, status: newStatus },
    });

    return this.findById(invoiceId, tenantId);
  }

  async cancel(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.invoice.update({ where: { id }, data: { status: InvoiceStatus.CANCELLED }, include: INVOICE_INCLUDE });
  }

  async getStats(tenantId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId },
      select: { status: true, total: true, paidAmount: true, dueDate: true },
    });
    const active = invoices.filter((i) => i.status !== 'CANCELLED');
    const totalBilled = active.reduce((s, i) => s + Number(i.total), 0);
    const totalCollected = active.reduce((s, i) => s + Number(i.paidAmount), 0);
    const pending = totalBilled - totalCollected;
    const overdueCount = active.filter((i) => i.status === 'OVERDUE').length;
    return { totalInvoices: active.length, totalBilled, totalCollected, pending, overdueCount };
  }
}
