import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto, UpdateEventStatusDto } from './dto/update-event.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('calendar')
@UseGuards(ModuleGuard)
@Controller('events')
export class EventsController {
  constructor(private readonly svc: EventsService) {}

  @Get('calendar')
  calendar(@CurrentTenantId() tenantId: string, @Query('start') start: string, @Query('end') end: string) {
    return this.svc.findByDateRange(tenantId, start, end);
  }

  @Get('upcoming')
  upcoming(@CurrentTenantId() tenantId: string, @Query('limit') limit: string) {
    return this.svc.getUpcoming(tenantId, parseInt(limit ?? '5'));
  }

  @Get('stats')
  stats(@CurrentTenantId() tenantId: string) {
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
  create(@Body() dto: CreateEventDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEventDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateEventStatusDto, @CurrentTenantId() tenantId: string) {
    return this.svc.updateStatus(id, dto.status, tenantId);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.cancel(id, tenantId);
  }
}
