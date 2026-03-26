import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

const MODULE_DEPENDENCIES: Record<string, string[]> = {
  rfid: ['inventory'],
  quotes: ['crm'],
  invoices: ['quotes'],
  email: ['crm'],
  paquetes: ['quotes'],
  checklist: ['quotes'],
};

const DATA_MODULES = ['crm', 'inventory', 'quotes', 'invoices'];

@Injectable()
export class ModuleRegistryService {
  constructor(private readonly prisma: PrismaService) {}

  findActiveByTenant(tenantId: string) {
    return this.prisma.tenantModule.findMany({
      where: { tenantId, isActive: true },
      orderBy: { moduleSlug: 'asc' },
    });
  }

  async isModuleActive(tenantId: string, moduleSlug: string): Promise<boolean> {
    const mod = await this.prisma.tenantModule.findUnique({
      where: { tenantId_moduleSlug: { tenantId, moduleSlug } },
    });
    return mod?.isActive ?? false;
  }

  async activateModule(tenantId: string, moduleSlug: string) {
    const deps = MODULE_DEPENDENCIES[moduleSlug];
    if (deps) {
      for (const dep of deps) {
        if (!(await this.isModuleActive(tenantId, dep))) {
          throw new BadRequestException(
            `Module "${moduleSlug}" requires "${dep}" to be active first`,
          );
        }
      }
    }

    if (moduleSlug === 'reports') {
      const anyData = await this.prisma.tenantModule.findFirst({
        where: { tenantId, isActive: true, moduleSlug: { in: DATA_MODULES } },
      });
      if (!anyData) {
        throw new BadRequestException(
          'Module "reports" requires at least one data module active',
        );
      }
    }

    return this.prisma.tenantModule.upsert({
      where: { tenantId_moduleSlug: { tenantId, moduleSlug } },
      update: { isActive: true, activatedAt: new Date(), deactivatedAt: null },
      create: { tenantId, moduleSlug, isActive: true },
    });
  }

  async deactivateModule(tenantId: string, moduleSlug: string) {
    for (const [mod, deps] of Object.entries(MODULE_DEPENDENCIES)) {
      if (deps.includes(moduleSlug) && (await this.isModuleActive(tenantId, mod))) {
        throw new BadRequestException(
          `Cannot deactivate "${moduleSlug}" while "${mod}" is active`,
        );
      }
    }

    return this.prisma.tenantModule.update({
      where: { tenantId_moduleSlug: { tenantId, moduleSlug } },
      data: { isActive: false, deactivatedAt: new Date() },
    });
  }
}
