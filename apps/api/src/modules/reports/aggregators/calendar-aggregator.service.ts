import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CalendarAggregatorService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(tenantId: string, dateRange: { from: Date; to: Date }) {
    const events = await this.prisma.event.findMany({
      where: { tenantId, startDate: { gte: dateRange.from, lte: dateRange.to } },
    });
    const upcoming = await this.prisma.event.findMany({
      where: { tenantId, startDate: { gte: new Date() }, status: { notIn: ['CANCELLED', 'COMPLETED'] } },
      orderBy: { startDate: 'asc' },
      take: 10,
    });

    const byTypeMap: Record<string, number> = {};
    const byStatusMap: Record<string, number> = {};
    for (const e of events) {
      byTypeMap[e.type] = (byTypeMap[e.type] ?? 0) + 1;
      byStatusMap[e.status] = (byStatusMap[e.status] ?? 0) + 1;
    }
    const eventsByType = Object.entries(byTypeMap).map(([name, value]) => ({ name, value }));
    const eventsByStatus = Object.entries(byStatusMap).map(([name, value]) => ({ name, value }));

    // events per month
    const monthMap: Record<string, number> = {};
    for (const e of events) {
      const key = `${e.startDate.getFullYear()}-${String(e.startDate.getMonth() + 1).padStart(2, '0')}`;
      monthMap[key] = (monthMap[key] ?? 0) + 1;
    }
    const eventsPerMonth = Object.entries(monthMap).sort().map(([month, count]) => ({ month, count }));

    return {
      totalEvents: events.length,
      eventsByType,
      eventsByStatus,
      eventsPerMonth,
      upcomingEvents: upcoming.map(e => ({ id: e.id, title: e.title, startDate: e.startDate, type: e.type, status: e.status })),
    };
  }
}
