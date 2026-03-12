import { PrismaClient, TenantPlan, TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── System Roles (tenantId = null) ──────────────────────────────────────
  const systemRoleDefs = [
    {
      slug: 'super_admin',
      name: 'Super Admin',
      description: 'Full system access',
      permissions: ['*'],
      isSystem: true,
    },
    {
      slug: 'tenant_admin',
      name: 'Tenant Admin',
      description: 'Full tenant access',
      permissions: ['tenant.*'],
      isSystem: true,
    },
    {
      slug: 'seller',
      name: 'Seller',
      description: 'Sales access',
      permissions: ['crm.*', 'quotes.*', 'invoices.read'],
      isSystem: true,
    },
    {
      slug: 'warehouse',
      name: 'Warehouse',
      description: 'Inventory access',
      permissions: ['inventory.*', 'rfid.*'],
      isSystem: true,
    },
  ];

  const systemRoles: Record<string, { id: string }> = {};
  for (const def of systemRoleDefs) {
    let role = await prisma.role.findFirst({ where: { slug: def.slug, tenantId: null } });
    if (!role) {
      role = await prisma.role.create({
        data: { ...def, tenantId: null, permissions: def.permissions },
      });
    }
    systemRoles[def.slug] = role;
  }
  console.log('✅ System roles created');

  // ── Demo Tenant ──────────────────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'av-demo' },
    update: {},
    create: {
      name: 'Audiovisuales Demo',
      slug: 'av-demo',
      plan: TenantPlan.AUDIOVISUAL_PRO,
      status: TenantStatus.ACTIVE,
    },
  });
  console.log('✅ Demo tenant created:', tenant.slug);

  // ── Tenant Modules ───────────────────────────────────────────────────────
  const activeModules = ['crm', 'inventory', 'quotes', 'reports'];
  for (const moduleSlug of activeModules) {
    await prisma.tenantModule.upsert({
      where: { tenantId_moduleSlug: { tenantId: tenant.id, moduleSlug } },
      update: { isActive: true },
      create: { tenantId: tenant.id, moduleSlug, isActive: true },
    });
  }
  console.log('✅ Tenant modules created:', activeModules.join(', '));

  // ── Tenant Roles ─────────────────────────────────────────────────────────
  const tenantRoleDefs = [
    { slug: 'admin',      name: 'Admin',      permissions: ['tenant.*'] },
    { slug: 'vendedor',   name: 'Vendedor',   permissions: ['crm.*', 'quotes.*'] },
    { slug: 'bodeguero',  name: 'Bodeguero',  permissions: ['inventory.*', 'rfid.*'] },
  ];

  const tenantRoles: Record<string, { id: string }> = {};
  for (const def of tenantRoleDefs) {
    let role = await prisma.role.findFirst({ where: { slug: def.slug, tenantId: tenant.id } });
    if (!role) {
      role = await prisma.role.create({
        data: { ...def, tenantId: tenant.id, permissions: def.permissions, isSystem: false },
      });
    }
    tenantRoles[def.slug] = role;
  }
  console.log('✅ Tenant roles created');

  // ── Super Admin User ─────────────────────────────────────────────────────
  let superAdmin = await prisma.user.findFirst({
    where: { email: 'admin@system.com', tenantId: null },
  });
  if (!superAdmin) {
    superAdmin = await prisma.user.create({
      data: {
        email: 'admin@system.com',
        passwordHash: await bcrypt.hash('Admin123!', 10),
        firstName: 'System',
        lastName: 'Admin',
        isSuperAdmin: true,
        tenantId: null,
        roleId: systemRoles['super_admin'].id,
        isActive: true,
      },
    });
  }
  console.log('✅ Super admin created: admin@system.com');

  // ── Tenant Admin User ────────────────────────────────────────────────────
  let tenantAdmin = await prisma.user.findFirst({
    where: { email: 'admin@av-demo.com', tenantId: tenant.id },
  });
  if (!tenantAdmin) {
    await prisma.user.create({
      data: {
        email: 'admin@av-demo.com',
        passwordHash: await bcrypt.hash('Admin123!', 10),
        firstName: 'Tenant',
        lastName: 'Admin',
        isSuperAdmin: false,
        tenantId: tenant.id,
        roleId: tenantRoles['admin'].id,
        isActive: true,
      },
    });
  }
  console.log('✅ Tenant admin created: admin@av-demo.com');

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
