import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('email')
@UseGuards(ModuleGuard)
@Controller('email/campaigns')
export class CampaignsController {
  constructor(private readonly svc: CampaignsService) {}

  @Get('recipient-count')
  getRecipientCount(@Body() body: { segmentFilter: Record<string, unknown> }, @CurrentTenantId() tenantId: string) {
    return this.svc.getRecipientCount(body.segmentFilter ?? {}, tenantId);
  }

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: any) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Get(':id/stats')
  getStats(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.getStats(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateCampaignDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCampaignDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/send')
  send(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.send(id, tenantId);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.cancel(id, tenantId);
  }
}
