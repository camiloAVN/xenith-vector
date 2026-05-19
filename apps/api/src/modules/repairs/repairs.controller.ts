import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { RepairsService } from './repairs.service';
import { CreateRepairDto, CompleteRepairDto } from './dto/create-repair.dto';
import { UpdateRepairDto } from './dto/update-repair.dto';
import { ModuleGuard } from '../../common/guards/module.guard';
import { RequireModule } from '../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/jwt-payload.interface';

@RequireModule('inventory')
@UseGuards(ModuleGuard)
@Controller('repairs')
export class RepairsController {
  constructor(private readonly svc: RepairsService) {}

  @Get('stats')
  getStats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: any) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateRepairDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateRepairDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/complete')
  complete(@Param('id') id: string, @Body() dto: CompleteRepairDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.complete(id, dto, tenantId, user.sub);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.cancel(id, tenantId, user.sub);
  }
}
