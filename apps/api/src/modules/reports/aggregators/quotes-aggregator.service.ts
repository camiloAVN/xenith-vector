import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class QuotesAggregatorService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(tenantId: string, dateRange: { from: Date; to: Date }) {
    const [quotes, invoices, payments] = await Promise.all([
      this.prisma.quote.findMany({
        where: { tenantId, createdAt: { gte: dateRange.from, lte: dateRange.to } },
        include: { contact: { select: { id: true, firstName: true, lastName: true } } },
      }),
      this.prisma.invoice.findMany({
        where: { tenantId },
        include: { payments: true },
      }),
      this.prisma.payment.findMany({
        where: { tenantId, paidAt: { gte: dateRange.from, lte: dateRange.to } },
      }),
    ]);

    const quotesByStatusRaw: Record<string, number> = {};
    for (const q of quotes) { quotesByStatusRaw[q.status] = (quotesByStatusRaw[q.status] ?? 0) + 1; }
    const quotesByStatus = Object.entries(quotesByStatusRaw).map(([name, value]) => ({ name, value }));

    const totalQuotedValue = quotes.reduce((s, q) => s + Number(q.total), 0);
    const acceptedQuotes = quotes.filter(q => q.status === 'ACCEPTED');
    const totalAcceptedValue = acceptedQuotes.reduce((s, q) => s + Number(q.total), 0);
    const conversionRate = quotes.length > 0 ? Math.round((acceptedQuotes.length / quotes.length) * 1000) / 10 : 0;

    // invoice summary
    const overdueInvoices = invoices.filter(i => i.status === 'OVERDUE' || (i.status !== 'PAID' && i.status !== 'CANCELLED' && new Date(i.dueDate) < new Date()));
    const invoiceSummary = {
      totalBilled: invoices.reduce((s, i) => s + Number(i.total), 0),
      totalPaid: invoices.reduce((s, i) => s + Number(i.paidAmount), 0),
      pending: invoices.filter(i => i.status !== 'PAID' && i.status !== 'CANCELLED').reduce((s, i) => s + (Number(i.total) - Number(i.paidAmount)), 0),
      overdueCount: overdueInvoices.length,
    };

    // payment method breakdown
    const payMap: Record<string, number> = {};
    for (const p of payments) { payMap[p.method] = (payMap[p.method] ?? 0) + Number(p.amount); }
    const paymentMethodBreakdown = Object.entries(payMap).map(([name, value]) => ({ name, value }));

    // aging report
    const now = new Date();
    const aging = { d0_30: 0, d31_60: 0, d61_90: 0, d90plus: 0 };
    for (const inv of invoices.filter(i => i.status !== 'PAID' && i.status !== 'CANCELLED')) {
      const days = Math.floor((now.getTime() - new Date(inv.dueDate).getTime()) / (1000 * 60 * 60 * 24));
      if (days <= 0) continue;
      if (days <= 30) aging.d0_30 += Number(inv.total) - Number(inv.paidAmount);
      else if (days <= 60) aging.d31_60 += Number(inv.total) - Number(inv.paidAmount);
      else if (days <= 90) aging.d61_90 += Number(inv.total) - Number(inv.paidAmount);
      else aging.d90plus += Number(inv.total) - Number(inv.paidAmount);
    }

    return {
      totalQuotes: quotes.length,
      quotesByStatus,
      totalQuotedValue,
      totalAcceptedValue,
      conversionRate,
      invoiceSummary,
      paymentMethodBreakdown,
      agingReport: aging,
    };
  }
}
