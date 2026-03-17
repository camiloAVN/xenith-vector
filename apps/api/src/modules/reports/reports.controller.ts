import { Controller, Get, Param, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { CrmAggregatorService } from './aggregators/crm-aggregator.service';
import { InventoryAggregatorService } from './aggregators/inventory-aggregator.service';
import { QuotesAggregatorService } from './aggregators/quotes-aggregator.service';
import { CalendarAggregatorService } from './aggregators/calendar-aggregator.service';
import { TasksAggregatorService } from './aggregators/tasks-aggregator.service';
import { ExportService } from './export/export.service';
import { ModuleGuard } from '../../common/guards/module.guard';
import { RequireModule } from '../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';

@RequireModule('reports')
@UseGuards(ModuleGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly crmAggregator: CrmAggregatorService,
    private readonly inventoryAggregator: InventoryAggregatorService,
    private readonly quotesAggregator: QuotesAggregatorService,
    private readonly calendarAggregator: CalendarAggregatorService,
    private readonly tasksAggregator: TasksAggregatorService,
    private readonly exportService: ExportService,
  ) {}

  @Get('dashboard')
  getDashboard(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    return this.reportsService.getFullDashboard(tenantId, dateFrom ?? '', dateTo ?? '');
  }

  @Get('crm')
  getCrm(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };
    return this.crmAggregator.getDashboard(tenantId, dateRange);
  }

  @Get('inventory')
  getInventory(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };
    return this.inventoryAggregator.getDashboard(tenantId, dateRange);
  }

  @Get('quotes')
  getQuotes(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };
    return this.quotesAggregator.getDashboard(tenantId, dateRange);
  }

  @Get('calendar')
  getCalendar(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };
    return this.calendarAggregator.getDashboard(tenantId, dateRange);
  }

  @Get('tasks')
  getTasks(
    @CurrentTenantId() tenantId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
  ) {
    const dateRange = {
      from: new Date(dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      to: new Date(dateTo || new Date().toISOString()),
    };
    return this.tasksAggregator.getDashboard(tenantId, dateRange);
  }

  @Get('export/excel/:module')
  async exportExcel(
    @Param('module') module: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @CurrentTenantId() tenantId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.exportToExcel(tenantId, module, dateFrom ?? '', dateTo ?? '');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${module}-report.xlsx"`);
    res.send(buffer);
  }

  @Get('export/pdf/:module')
  async exportPdf(
    @Param('module') module: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @CurrentTenantId() tenantId: string,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${module}-report.json"`);
    res.send(JSON.stringify({ module, tenantId, dateFrom: dateFrom ?? '', dateTo: dateTo ?? '', note: 'PDF export not yet implemented' }));
  }
}
