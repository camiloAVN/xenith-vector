import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { MovementsService } from './movements.service';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';

@RequireModule('inventory')
@UseGuards(ModuleGuard)
@Controller('movements')
export class MovementsController {
  constructor(private readonly svc: MovementsService) {}

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query() filters: { stockItemId?: string; type?: string; dateFrom?: string; dateTo?: string; page?: string; pageSize?: string },
  ) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get('stock-item/:stockItemId')
  findByStockItem(@Param('stockItemId') stockItemId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findByStockItem(stockItemId, tenantId);
  }
}
