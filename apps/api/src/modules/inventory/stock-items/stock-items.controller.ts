import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { StockItemsService } from './stock-items.service';
import { CreateStockItemDto } from './dto/create-stock-item.dto';
import { UpdateStockItemDto } from './dto/update-stock-item.dto';
import { CheckOutDto, CheckInDto, BulkCreateDto, MaintenanceDto } from './dto/stock-movement.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('inventory')
@UseGuards(ModuleGuard)
@Controller('stock-items')
export class StockItemsController {
  constructor(private readonly svc: StockItemsService) {}

  @Get('search/serial/:serialNumber')
  findBySerial(@Param('serialNumber') serialNumber: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findBySerial(serialNumber, tenantId);
  }

  @Get('search/barcode/:barcode')
  findByBarcode(@Param('barcode') barcode: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findByBarcode(barcode, tenantId);
  }

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query() filters: { productId?: string; status?: string; locationId?: string; search?: string; page?: string; pageSize?: string },
  ) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateStockItemDto, @CurrentTenantId() tenantId: string) {
    return this.svc.create(dto, tenantId);
  }

  @Post('bulk')
  bulkCreate(@Body() dto: BulkCreateDto, @CurrentTenantId() tenantId: string) {
    return this.svc.bulkCreate(dto, tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStockItemDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post('check-out')
  checkOut(@Body() dto: CheckOutDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.checkOut(dto, tenantId, user.sub);
  }

  @Post('check-in')
  checkIn(@Body() dto: CheckInDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.checkIn(dto, tenantId, user.sub);
  }

  @Post(':id/maintenance')
  maintenance(@Param('id') id: string, @Body() dto: MaintenanceDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.sendToMaintenance(id, tenantId, user.sub, dto);
  }

  @Post(':id/return-maintenance')
  returnMaintenance(@Param('id') id: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.returnFromMaintenance(id, tenantId, user.sub);
  }

  @Post(':id/lost')
  lost(@Param('id') id: string, @Body() dto: MaintenanceDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.markAsLost(id, tenantId, user.sub, dto);
  }

  @Post(':id/found')
  found(@Param('id') id: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.markAsFound(id, tenantId, user.sub);
  }
}
