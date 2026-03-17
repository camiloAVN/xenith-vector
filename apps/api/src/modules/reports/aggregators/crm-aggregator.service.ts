import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CrmAggregatorService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(tenantId: string, dateRange: { from: Date; to: Date }) {
    const [totalContacts, newContacts, leads, activities] = await Promise.all([
      this.prisma.contact.count({ where: { tenantId, isActive: true } }),
      this.prisma.contact.count({ where: { tenantId, createdAt: { gte: dateRange.from, lte: dateRange.to } } }),
      this.prisma.lead.findMany({ where: { tenantId }, include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } } }),
      this.prisma.activity.findMany({ where: { tenantId, createdAt: { gte: dateRange.from, lte: dateRange.to } } }),
    ]);

    // contactsBySource
    const contactsRaw = await this.prisma.contact.groupBy({
      by: ['source'],
      where: { tenantId },
      _count: true,
    });
    const contactsBySource = contactsRaw.map(r => ({ name: r.source, value: r._count }));

    // leadsByStage
    const leadsByStageRaw = await this.prisma.lead.groupBy({
      by: ['stage'],
      where: { tenantId },
      _count: true,
    });
    const leadsByStage = leadsByStageRaw.map(r => ({ stage: r.stage, count: r._count }));

    // pipeline value
    const pipelineLeads = leads.filter(l => l.stage === 'PROPOSAL' || l.stage === 'NEGOTIATION');
    const pipelineValue = pipelineLeads.reduce((sum, l) => sum + Number(l.estimatedValue ?? 0), 0);

    // conversion rate: won / total
    const wonLeads = leads.filter(l => l.stage === 'WON');
    const conversionRate = leads.length > 0 ? (wonLeads.length / leads.length) * 100 : 0;

    // topSellers: ranking by assignedToId for WON leads in period
    const wonInPeriod = leads.filter(l => l.stage === 'WON' && l.wonAt && l.wonAt >= dateRange.from && l.wonAt <= dateRange.to);
    const sellerMap = new Map<string, { name: string; count: number }>();
    for (const lead of wonInPeriod) {
      if (lead.assignedTo) {
        const key = lead.assignedTo.id;
        if (!sellerMap.has(key)) sellerMap.set(key, { name: `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}`, count: 0 });
        sellerMap.get(key)!.count++;
      }
    }
    const topSellers = [...sellerMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    // activitySummary
    const actMap: Record<string, number> = {};
    for (const act of activities) {
      actMap[act.type] = (actMap[act.type] ?? 0) + 1;
    }
    const activitySummary = Object.entries(actMap).map(([type, count]) => ({ type, count }));

    return {
      totalContacts,
      newContactsInPeriod: newContacts,
      contactsBySource,
      totalLeads: leads.length,
      leadsByStage,
      conversionRate: Math.round(conversionRate * 10) / 10,
      pipelineValue,
      topSellers,
      activitySummary,
    };
  }
}
