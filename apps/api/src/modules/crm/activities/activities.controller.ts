import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@Controller('activities')
@RequireModule('crm')
@UseGuards(ModuleGuard)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get('recent')
  recent(@CurrentTenantId() tenantId: string, @Query('limit') limit = '20') {
    return this.activitiesService.findRecent(tenantId, parseInt(limit));
  }

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('contactId') contactId?: string,
    @Query('leadId') leadId?: string,
  ) {
    if (contactId) return this.activitiesService.findByContact(contactId, tenantId);
    if (leadId) return this.activitiesService.findByLead(leadId, tenantId);
    return this.activitiesService.findRecent(tenantId);
  }

  @Post()
  create(
    @Body() dto: CreateActivityDto,
    @CurrentTenantId() tenantId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.activitiesService.create(dto, tenantId, user.sub);
  }

  @Post(':id/complete')
  complete(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.activitiesService.complete(id, tenantId);
  }
}
