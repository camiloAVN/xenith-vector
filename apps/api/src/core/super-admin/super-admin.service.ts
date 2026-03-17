import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class SuperAdminService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [tenants, users, moduleStats, recentAudit] = await Promise.all([
      this.prisma.tenant.findMany({ select: { id: true, status: true, plan: true } }),
      this.prisma.user.count({ where: { isSuperAdmin: false } }),
      this.prisma.tenantModule.groupBy({ by: ['moduleSlug'], where: { isActive: true }, _count: true }),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { user: { select: { firstName: true, lastName: true, email: true } } },
      }),
    ]);

    const PLAN_MRR: Record<string, number> = {
      STARTER: 0,
      BUSINESS: 150000,
      AUDIOVISUAL_PRO: 300000,
      WEDDING_SUITE: 280000,
      ENTERPRISE: 800000,
    };
    const mrr = tenants
      .filter(t => t.status === 'ACTIVE')
      .reduce((s, t) => s + (PLAN_MRR[t.plan] ?? 0), 0);

    const planCount: Record<string, number> = {};
    for (const t of tenants) { planCount[t.plan] = (planCount[t.plan] ?? 0) + 1; }

    return {
      totalTenants: tenants.length,
      activeTenants: tenants.filter(t => t.status === 'ACTIVE').length,
      suspendedTenants: tenants.filter(t => t.status === 'SUSPENDED').length,
      trialTenants: tenants.filter(t => t.status === 'TRIAL').length,
      totalUsers: users,
      mrr,
      modulePopularity: moduleStats
        .map(m => ({ module: m.moduleSlug, count: m._count }))
        .sort((a, b) => b.count - a.count),
      tenantsByPlan: Object.entries(planCount).map(([plan, count]) => ({ plan, count })),
      recentActivity: recentAudit,
    };
  }

  async getTenantUsage(tenantId: string) {
    const [contacts, leads, products, stockItems, quotes, invoices, events, boards, tasks] = await Promise.all([
      this.prisma.contact.count({ where: { tenantId } }),
      this.prisma.lead.count({ where: { tenantId } }),
      this.prisma.product.count({ where: { tenantId } }),
      this.prisma.stockItem.count({ where: { tenantId } }),
      this.prisma.quote.count({ where: { tenantId } }),
      this.prisma.invoice.count({ where: { tenantId } }),
      this.prisma.event.count({ where: { tenantId } }),
      this.prisma.board.count({ where: { tenantId } }),
      this.prisma.task.count({ where: { tenantId } }),
    ]);
    return { contacts, leads, products, stockItems, quotes, invoices, events, boards, tasks };
  }

  async getAuditLog(filters: {
    tenantId?: string;
    action?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 50;
    const where: Record<string, unknown> = {};
    if (filters.tenantId) where.tenantId = filters.tenantId;
    if (filters.action) where.action = { contains: filters.action };
    if (filters.dateFrom || filters.dateTo) {
      const createdAt: Record<string, Date> = {};
      if (filters.dateFrom) createdAt.gte = new Date(filters.dateFrom);
      if (filters.dateTo) createdAt.lte = new Date(filters.dateTo);
      where.createdAt = createdAt;
    }
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { firstName: true, lastName: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getTenantUsers(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      include: { role: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTenantActivity(tenantId: string) {
    return this.prisma.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { user: { select: { firstName: true, lastName: true } } },
    });
  }
}
