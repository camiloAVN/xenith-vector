import { Controller, Get, Param, Post } from '@nestjs/common';
import { ModuleRegistryService } from './module-registry.service';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';
import { SuperAdminOnly } from '../../common/decorators/super-admin-only.decorator';

@Controller()
export class ModuleRegistryController {
  constructor(private readonly moduleRegistryService: ModuleRegistryService) {}

  /** GET /api/tenant/modules — current tenant's active modules (from JWT) */
  @Get('tenant/modules')
  getMyModules(@CurrentTenantId() tenantId: string) {
    return this.moduleRegistryService.findActiveByTenant(tenantId);
  }

  /** POST /api/tenant/modules/:slug/activate */
  @Post('tenant/modules/:slug/activate')
  activate(@Param('slug') slug: string, @CurrentTenantId() tenantId: string) {
    return this.moduleRegistryService.activateModule(tenantId, slug);
  }

  /** POST /api/tenant/modules/:slug/deactivate */
  @Post('tenant/modules/:slug/deactivate')
  deactivate(@Param('slug') slug: string, @CurrentTenantId() tenantId: string) {
    return this.moduleRegistryService.deactivateModule(tenantId, slug);
  }

  /** GET /api/tenants/:tenantId/modules — super admin only */
  @Get('tenants/:tenantId/modules')
  @SuperAdminOnly()
  getTenantModules(@Param('tenantId') tenantId: string) {
    return this.moduleRegistryService.findActiveByTenant(tenantId);
  }

  /** POST /api/tenants/:tenantId/modules/:slug/activate — super admin only */
  @Post('tenants/:tenantId/modules/:slug/activate')
  @SuperAdminOnly()
  activateForTenant(@Param('tenantId') tenantId: string, @Param('slug') slug: string) {
    return this.moduleRegistryService.activateModule(tenantId, slug);
  }

  /** POST /api/tenants/:tenantId/modules/:slug/deactivate — super admin only */
  @Post('tenants/:tenantId/modules/:slug/deactivate')
  @SuperAdminOnly()
  deactivateForTenant(@Param('tenantId') tenantId: string, @Param('slug') slug: string) {
    return this.moduleRegistryService.deactivateModule(tenantId, slug);
  }
}
