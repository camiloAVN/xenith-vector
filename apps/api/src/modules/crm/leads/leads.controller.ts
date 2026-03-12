import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { LeadStage } from '@prisma/client';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadStageDto } from './dto/update-lead-stage.dto';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { ModuleGuard } from '../../../common/guards/module.guard';

@Controller('leads')
@RequireModule('crm')
@UseGuards(ModuleGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get('kanban')
  kanban(@CurrentTenantId() tenantId: string) {
    return this.leadsService.findByStage(tenantId);
  }

  @Get('stats')
  stats(@CurrentTenantId() tenantId: string) {
    return this.leadsService.getStats(tenantId);
  }

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('stage') stage?: LeadStage,
    @Query('assignedToId') assignedToId?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    return this.leadsService.findAll(tenantId, {
      stage, assignedToId, search,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  @Get(':id')
  findById(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.leadsService.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateLeadDto, @CurrentTenantId() tenantId: string) {
    return this.leadsService.create(dto, tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLeadDto, @CurrentTenantId() tenantId: string) {
    return this.leadsService.update(id, dto, tenantId);
  }

  @Patch(':id/stage')
  updateStage(@Param('id') id: string, @Body() dto: UpdateLeadStageDto, @CurrentTenantId() tenantId: string) {
    return this.leadsService.updateStage(id, dto.stage, tenantId, dto.lostReason);
  }
}
