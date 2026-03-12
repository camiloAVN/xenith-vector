import {
  PrismaClient,
  TenantPlan,
  TenantStatus,
  ContactSource,
  LeadStage,
  ActivityType,
  LocationType,
  StockItemStatus,
  ItemCondition,
  MovementType,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── System Roles ──────────────────────────────────────────────────────────
  const systemRoleDefs = [
    { slug: 'super_admin', name: 'Super Admin', description: 'Full system access', permissions: ['*'], isSystem: true },
    { slug: 'tenant_admin', name: 'Tenant Admin', description: 'Full tenant access', permissions: ['tenant.*'], isSystem: true },
    { slug: 'seller', name: 'Seller', description: 'Sales access', permissions: ['crm.*', 'quotes.*', 'invoices.read'], isSystem: true },
    { slug: 'warehouse', name: 'Warehouse', description: 'Inventory access', permissions: ['inventory.*', 'rfid.*'], isSystem: true },
  ];

  const systemRoles: Record<string, { id: string }> = {};
  for (const def of systemRoleDefs) {
    let role = await prisma.role.findFirst({ where: { slug: def.slug, tenantId: null } });
    if (!role) role = await prisma.role.create({ data: { ...def, tenantId: null } });
    systemRoles[def.slug] = role;
  }
  console.log('✅ System roles created');

  // ── Demo Tenant ───────────────────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'av-demo' },
    update: {},
    create: { name: 'Audiovisuales Demo', slug: 'av-demo', plan: TenantPlan.AUDIOVISUAL_PRO, status: TenantStatus.ACTIVE },
  });
  console.log('✅ Demo tenant:', tenant.slug);

  // ── Tenant Modules ────────────────────────────────────────────────────────
  for (const moduleSlug of ['crm', 'inventory', 'quotes', 'reports']) {
    await prisma.tenantModule.upsert({
      where: { tenantId_moduleSlug: { tenantId: tenant.id, moduleSlug } },
      update: { isActive: true },
      create: { tenantId: tenant.id, moduleSlug, isActive: true },
    });
  }
  console.log('✅ Tenant modules created');

  // ── Tenant Roles ──────────────────────────────────────────────────────────
  const tenantRoleDefs = [
    { slug: 'admin', name: 'Admin', permissions: ['tenant.*'] },
    { slug: 'vendedor', name: 'Vendedor', permissions: ['crm.*', 'quotes.*'] },
    { slug: 'bodeguero', name: 'Bodeguero', permissions: ['inventory.*', 'rfid.*'] },
  ];

  const tenantRoles: Record<string, { id: string }> = {};
  for (const def of tenantRoleDefs) {
    let role = await prisma.role.findFirst({ where: { slug: def.slug, tenantId: tenant.id } });
    if (!role) role = await prisma.role.create({ data: { ...def, tenantId: tenant.id, isSystem: false } });
    tenantRoles[def.slug] = role;
  }
  console.log('✅ Tenant roles created');

  // ── Users ─────────────────────────────────────────────────────────────────
  let superAdmin = await prisma.user.findFirst({ where: { email: 'admin@system.com', tenantId: null } });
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
  console.log('✅ Super admin: admin@system.com');

  let tenantAdmin = await prisma.user.findFirst({ where: { email: 'admin@av-demo.com', tenantId: tenant.id } });
  if (!tenantAdmin) {
    tenantAdmin = await prisma.user.create({
      data: {
        email: 'admin@av-demo.com',
        passwordHash: await bcrypt.hash('Admin123!', 10),
        firstName: 'Carlos',
        lastName: 'López',
        isSuperAdmin: false,
        tenantId: tenant.id,
        roleId: tenantRoles['admin'].id,
        isActive: true,
      },
    });
  }
  console.log('✅ Tenant admin: admin@av-demo.com');

  // ── CRM: Companies ────────────────────────────────────────────────────────
  const companiesDefs = [
    { name: 'Eventos XYZ', industry: 'Eventos', phone: '+52 55 1234 5678', nit: 'EXY-123456' },
    { name: 'Bodas Elegantes', industry: 'Bodas', phone: '+52 55 9876 5432', website: 'https://bodaselegantes.mx' },
    { name: 'Productora Multimedia', industry: 'Producción audiovisual', phone: '+52 33 4567 8901', nit: 'PMM-789012' },
  ];

  const companies: Record<string, { id: string }> = {};
  for (const def of companiesDefs) {
    let company = await prisma.company.findFirst({ where: { tenantId: tenant.id, name: def.name } });
    if (!company) company = await prisma.company.create({ data: { ...def, tenantId: tenant.id } });
    companies[def.name] = company;
  }
  console.log('✅ CRM Companies created');

  // ── CRM: Contacts ─────────────────────────────────────────────────────────
  const contactsDefs = [
    { firstName: 'Ana', lastName: 'Martínez', email: 'ana@eventosxyz.com', phone: '+52 55 1111 2222', companyName: 'Eventos XYZ', position: 'Directora de Eventos', source: ContactSource.REFERRAL },
    { firstName: 'Roberto', lastName: 'Gómez', email: 'roberto@bodaselegantes.mx', phone: '+52 55 3333 4444', companyName: 'Bodas Elegantes', position: 'Coordinador', source: ContactSource.WEBSITE },
    { firstName: 'Sofía', lastName: 'Hernández', email: 'sofia@productora.mx', phone: '+52 33 5555 6666', companyName: 'Productora Multimedia', position: 'Productora', source: ContactSource.SOCIAL_MEDIA },
    { firstName: 'Miguel', lastName: 'Torres', email: 'miguel@gmail.com', phone: '+52 55 7777 8888', companyName: null, position: null, source: ContactSource.MANUAL },
    { firstName: 'Laura', lastName: 'Ramírez', email: 'laura@eventosxyz.com', phone: '+52 55 9999 0000', companyName: 'Eventos XYZ', position: 'Gerente Comercial', source: ContactSource.EVENT },
  ];

  const contacts: Record<string, { id: string }> = {};
  for (const { companyName, ...def } of contactsDefs) {
    const key = `${def.firstName} ${def.lastName}`;
    let contact = await prisma.contact.findFirst({ where: { tenantId: tenant.id, email: def.email ?? undefined } });
    if (!contact) {
      contact = await prisma.contact.create({
        data: {
          ...def,
          tenantId: tenant.id,
          companyId: companyName ? companies[companyName]?.id ?? null : null,
        },
      });
    }
    contacts[key] = contact;
  }
  console.log('✅ CRM Contacts created');

  // ── CRM: Leads ────────────────────────────────────────────────────────────
  const leadsDefs = [
    {
      title: 'Evento Corporativo Samsung - Julio 2026',
      contactKey: 'Ana Martínez',
      stage: LeadStage.NEW,
      estimatedValue: 85000,
      source: ContactSource.REFERRAL,
    },
    {
      title: 'Boda Gómez-Sánchez - Diciembre 2026',
      contactKey: 'Roberto Gómez',
      stage: LeadStage.CONTACTED,
      estimatedValue: 45000,
      source: ContactSource.WEBSITE,
    },
    {
      title: 'Producción Video Corporativo TechMX',
      contactKey: 'Sofía Hernández',
      stage: LeadStage.PROPOSAL,
      estimatedValue: 32000,
      source: ContactSource.SOCIAL_MEDIA,
    },
    {
      title: 'Festival de Música Indie - Agosto 2026',
      contactKey: 'Laura Ramírez',
      stage: LeadStage.WON,
      estimatedValue: 120000,
      source: ContactSource.EVENT,
      wonAt: new Date(),
    },
  ];

  const leads: Record<string, { id: string }> = {};
  for (const { contactKey, wonAt, ...def } of leadsDefs) {
    const existing = await prisma.lead.findFirst({ where: { tenantId: tenant.id, title: def.title } });
    if (!existing) {
      const lead = await prisma.lead.create({
        data: {
          ...def,
          tenantId: tenant.id,
          contactId: contacts[contactKey].id,
          assignedToId: tenantAdmin.id,
          estimatedValue: def.estimatedValue,
          wonAt: wonAt ?? null,
        },
      });
      leads[def.title] = lead;
    } else {
      leads[def.title] = existing;
    }
  }
  console.log('✅ CRM Leads created');

  // ── CRM: Activities ───────────────────────────────────────────────────────
  const activitiesDefs = [
    {
      type: ActivityType.CALL,
      title: 'Llamada inicial de prospección',
      description: 'Se explicaron los servicios de audiovisual y se acordó enviar propuesta.',
      contactKey: 'Ana Martínez',
      leadTitle: 'Evento Corporativo Samsung - Julio 2026',
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      type: ActivityType.EMAIL,
      title: 'Envío de portafolio y propuesta inicial',
      description: 'Se envió el portafolio completo y una cotización preliminar.',
      contactKey: 'Roberto Gómez',
      leadTitle: 'Boda Gómez-Sánchez - Diciembre 2026',
      completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
    {
      type: ActivityType.MEETING,
      title: 'Reunión presencial para revisión de propuesta',
      description: 'Se revisó la propuesta técnica y financiera. El cliente solicita ajustes en el paquete.',
      contactKey: 'Sofía Hernández',
      leadTitle: 'Producción Video Corporativo TechMX',
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    },
  ];

  for (const { contactKey, leadTitle, ...def } of activitiesDefs) {
    const existing = await prisma.activity.findFirst({ where: { tenantId: tenant.id, title: def.title } });
    if (!existing) {
      await prisma.activity.create({
        data: {
          ...def,
          tenantId: tenant.id,
          userId: tenantAdmin.id,
          contactId: contacts[contactKey]?.id ?? null,
          leadId: leads[leadTitle]?.id ?? null,
        },
      });
    }
  }
  console.log('✅ CRM Activities created');

  // ── Inventory: Locations ──────────────────────────────────────────────────
  let bodega = await prisma.location.findFirst({ where: { tenantId: tenant.id, name: 'Bodega Principal' } });
  if (!bodega) bodega = await prisma.location.create({ data: { tenantId: tenant.id, name: 'Bodega Principal', type: LocationType.WAREHOUSE } });

  let zonaAudio = await prisma.location.findFirst({ where: { tenantId: tenant.id, name: 'Zona Audio' } });
  if (!zonaAudio) zonaAudio = await prisma.location.create({ data: { tenantId: tenant.id, name: 'Zona Audio', type: LocationType.ZONE, parentId: bodega.id } });

  let zonaVideo = await prisma.location.findFirst({ where: { tenantId: tenant.id, name: 'Zona Video' } });
  if (!zonaVideo) zonaVideo = await prisma.location.create({ data: { tenantId: tenant.id, name: 'Zona Video', type: LocationType.ZONE, parentId: bodega.id } });

  let vehiculo = await prisma.location.findFirst({ where: { tenantId: tenant.id, name: 'Vehículo Operaciones' } });
  if (!vehiculo) vehiculo = await prisma.location.create({ data: { tenantId: tenant.id, name: 'Vehículo Operaciones', type: LocationType.VEHICLE } });

  console.log('✅ Inventory Locations created');

  // ── Inventory: Categories ─────────────────────────────────────────────────
  let catAudio = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'audio' } });
  if (!catAudio) catAudio = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Audio', slug: 'audio' } });

  let catMicros = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'microfonos' } });
  if (!catMicros) catMicros = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Micrófonos', slug: 'microfonos', parentId: catAudio.id } });

  let catParlantes = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'parlantes' } });
  if (!catParlantes) catParlantes = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Parlantes', slug: 'parlantes', parentId: catAudio.id } });

  let catVideo = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'video' } });
  if (!catVideo) catVideo = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Video', slug: 'video' } });

  let catCamaras = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'camaras' } });
  if (!catCamaras) catCamaras = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Cámaras', slug: 'camaras', parentId: catVideo.id } });

  let catPantallas = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'pantallas-led' } });
  if (!catPantallas) catPantallas = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Pantallas LED', slug: 'pantallas-led', parentId: catVideo.id } });

  let catIluminacion = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'iluminacion' } });
  if (!catIluminacion) catIluminacion = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Iluminación', slug: 'iluminacion' } });

  let catEstructura = await prisma.category.findFirst({ where: { tenantId: tenant.id, slug: 'estructura' } });
  if (!catEstructura) catEstructura = await prisma.category.create({ data: { tenantId: tenant.id, name: 'Estructura', slug: 'estructura' } });

  console.log('✅ Inventory Categories created');

  // ── Inventory: Products ───────────────────────────────────────────────────
  const productDefs = [
    { sku: 'MIC-SM58', name: 'Micrófono Shure SM58', categoryId: catMicros.id, dailyRentalPrice: 25000, replacementValue: 350000, minStock: 2 },
    { sku: 'SPK-QSC-K12', name: 'Parlante QSC K12.2', categoryId: catParlantes.id, dailyRentalPrice: 80000, replacementValue: 2800000, minStock: 1 },
    { sku: 'CAM-SONY-A7III', name: 'Cámara Sony A7III', categoryId: catCamaras.id, dailyRentalPrice: 150000, replacementValue: 6500000, minStock: 1 },
    { sku: 'LED-P3-1X1', name: 'Pantalla LED P3 Indoor 1x1m', categoryId: catPantallas.id, dailyRentalPrice: 200000, replacementValue: 4500000, minStock: 2 },
    { sku: 'LUZ-PAR-18', name: 'Par LED RGBA 18x10W', categoryId: catIluminacion.id, dailyRentalPrice: 35000, replacementValue: 450000, minStock: 3 },
    { sku: 'STR-TRUSS-3M', name: 'Truss Cuadrado 3m', categoryId: catEstructura.id, dailyRentalPrice: 45000, replacementValue: 800000, minStock: 2 },
  ];

  const products: Record<string, { id: string }> = {};
  for (const def of productDefs) {
    let prod = await prisma.product.findFirst({ where: { tenantId: tenant.id, sku: def.sku } });
    if (!prod) prod = await prisma.product.create({ data: { ...def, tenantId: tenant.id } });
    products[def.sku] = prod;
  }
  console.log('✅ Inventory Products created');

  // ── Inventory: StockItems ─────────────────────────────────────────────────
  const stockDefs: { sku: string; items: { serial: string; locationId: string; condition?: ItemCondition }[] }[] = [
    { sku: 'MIC-SM58', items: [
      { serial: 'SM58-001', locationId: zonaAudio.id },
      { serial: 'SM58-002', locationId: zonaAudio.id },
      { serial: 'SM58-003', locationId: zonaAudio.id },
    ]},
    { sku: 'SPK-QSC-K12', items: [
      { serial: 'QSC-001', locationId: zonaAudio.id },
      { serial: 'QSC-002', locationId: zonaAudio.id },
    ]},
    { sku: 'CAM-SONY-A7III', items: [
      { serial: 'A7III-001', locationId: zonaVideo.id },
      { serial: 'A7III-002', locationId: zonaVideo.id, condition: ItemCondition.GOOD },
    ]},
    { sku: 'LED-P3-1X1', items: [
      { serial: 'LED-001', locationId: zonaVideo.id },
      { serial: 'LED-002', locationId: zonaVideo.id },
      { serial: 'LED-003', locationId: zonaVideo.id },
    ]},
    { sku: 'LUZ-PAR-18', items: [
      { serial: 'PAR-001', locationId: bodega.id },
      { serial: 'PAR-002', locationId: bodega.id },
      { serial: 'PAR-003', locationId: bodega.id },
    ]},
    { sku: 'STR-TRUSS-3M', items: [
      { serial: 'TRUSS-001', locationId: bodega.id },
      { serial: 'TRUSS-002', locationId: bodega.id },
    ]},
  ];

  const createdItems: { id: string; productId: string; locationId: string | null }[] = [];
  for (const { sku, items } of stockDefs) {
    const product = products[sku];
    if (!product) continue;
    for (const { serial, locationId, condition } of items) {
      let item = await prisma.stockItem.findFirst({ where: { tenantId: tenant.id, serialNumber: serial } });
      if (!item) {
        item = await prisma.stockItem.create({
          data: {
            tenantId: tenant.id,
            productId: product.id,
            serialNumber: serial,
            locationId,
            status: StockItemStatus.AVAILABLE,
            condition: condition ?? ItemCondition.GOOD,
            acquiredAt: new Date(),
          },
        });
      }
      createdItems.push({ id: item.id, productId: product.id, locationId });
    }
  }
  console.log('✅ Inventory StockItems created');

  // ── Inventory: StockMovements (initial check-in) ──────────────────────────
  for (const item of createdItems.slice(0, 5)) {
    const existing = await prisma.stockMovement.findFirst({ where: { stockItemId: item.id, type: MovementType.CHECK_IN } });
    if (!existing) {
      await prisma.stockMovement.create({
        data: {
          tenantId: tenant.id,
          stockItemId: item.id,
          type: MovementType.CHECK_IN,
          toLocationId: item.locationId,
          userId: tenantAdmin.id,
          notes: 'Ingreso inicial al inventario',
        },
      });
    }
  }
  console.log('✅ Inventory StockMovements created');

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
