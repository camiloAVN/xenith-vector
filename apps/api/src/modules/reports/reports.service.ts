import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CrmAggregatorService } from './aggregators/crm-aggregator.service';
import { InventoryAggregatorService } from './aggregators/inventory-aggregator.service';
import { QuotesAggregatorService } from './aggregators/quotes-aggregator.service';
import { CalendarAggregatorService } from './aggregators/calendar-aggregator.service';
import { TasksAggregatorService } from './aggregators/tasks-aggregator.service';

@Injectable()
export class ReportsService {
  constructor(
    private prisma: PrismaService,
    private crm: CrmAggregatorService,
    private inventory: InventoryAggregatorService,
    private quotes: QuotesAggregatorService,
    private calendar: CalendarAggregatorService,
    private tasks: TasksAggregatorService,
  ) {}

  async getFullDashboard(tenantId: string, dateFrom: string, dateTo: string) {
    // Get active modules for tenant
    const modules = await this.prisma.tenantModule.findMany({
      where: { tenantId, isActive: true },
    });
    const active = new Set(modules.map(m => m.moduleSlug));

    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };

    const [crm, inventory, quotes, calendar, tasks] = await Promise.all([
      active.has('crm') ? this.crm.getDashboard(tenantId, dateRange) : Promise.resolve(null),
      active.has('inventory') ? this.inventory.getDashboard(tenantId, dateRange) : Promise.resolve(null),
      active.has('quotes') ? this.quotes.getDashboard(tenantId, dateRange) : Promise.resolve(null),
      active.has('calendar') ? this.calendar.getDashboard(tenantId, dateRange) : Promise.resolve(null),
      active.has('tasks') ? this.tasks.getDashboard(tenantId, dateRange) : Promise.resolve(null),
    ]);

    return { crm, inventory, quotes, calendar, tasks };
  }
}
