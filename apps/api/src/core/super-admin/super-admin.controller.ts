import { Controller, Get, Param, Query } from '@nestjs/common';
import { SuperAdminService } from './super-admin.service';
import { SuperAdminOnly } from '../../common/decorators/super-admin-only.decorator';

@SuperAdminOnly()
@Controller('super-admin')
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @Get('stats')
  getStats() {
    return this.superAdminService.getStats();
  }

  @Get('tenants/:id/usage')
  getTenantUsage(@Param('id') id: string) {
    return this.superAdminService.getTenantUsage(id);
  }

  @Get('tenants/:id/users')
  getTenantUsers(@Param('id') id: string) {
    return this.superAdminService.getTenantUsers(id);
  }

  @Get('tenants/:id/activity')
  getTenantActivity(@Param('id') id: string) {
    return this.superAdminService.getTenantActivity(id);
  }

  @Get('audit-log')
  getAuditLog(
    @Query('tenantId') tenantId: string,
    @Query('action') action: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Query('page') page: string,
    @Query('pageSize') pageSize: string,
  ) {
    return this.superAdminService.getAuditLog({
      tenantId: tenantId || undefined,
      action: action || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page: page ? parseInt(page) : undefined,
      pageSize: pageSize ? parseInt(pageSize) : undefined,
    });
  }
}
