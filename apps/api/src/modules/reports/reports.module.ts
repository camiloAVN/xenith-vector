import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { CrmAggregatorService } from './aggregators/crm-aggregator.service';
import { InventoryAggregatorService } from './aggregators/inventory-aggregator.service';
import { QuotesAggregatorService } from './aggregators/quotes-aggregator.service';
import { CalendarAggregatorService } from './aggregators/calendar-aggregator.service';
import { TasksAggregatorService } from './aggregators/tasks-aggregator.service';
import { ExportService } from './export/export.service';

@Module({
  controllers: [ReportsController],
  providers: [
    ReportsService,
    CrmAggregatorService,
    InventoryAggregatorService,
    QuotesAggregatorService,
    CalendarAggregatorService,
    TasksAggregatorService,
    ExportService,
  ],
})
export class ReportsModule {}
