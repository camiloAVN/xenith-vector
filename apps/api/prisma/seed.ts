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
  QuoteStatus,
  QuoteItemType,
  InvoiceStatus,
  PaymentMethod,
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

  // ── Quotes & Invoices ─────────────────────────────────────────────────────

  // Sequences
  await prisma.quoteSequence.upsert({
    where: { tenantId_prefix: { tenantId: tenant.id, prefix: 'COT' } },
    update: {},
    create: { tenantId: tenant.id, prefix: 'COT', lastNumber: 2 },
  });
  await prisma.invoiceSequence.upsert({
    where: { tenantId_prefix: { tenantId: tenant.id, prefix: 'FAC' } },
    update: {},
    create: { tenantId: tenant.id, prefix: 'FAC', lastNumber: 1 },
  });

  const anaMartinez = contacts['Ana Martínez'];

  // COT-001: Audio Boda Rodríguez - ACCEPTED
  let cot001 = await prisma.quote.findFirst({ where: { tenantId: tenant.id, number: 'COT-001' } });
  if (!cot001) {
    cot001 = await prisma.quote.create({
      data: {
        tenantId: tenant.id,
        number: 'COT-001',
        contactId: anaMartinez.id,
        title: 'Audio Boda Rodríguez',
        status: QuoteStatus.ACCEPTED,
        eventDate: new Date('2026-06-15'),
        eventLocation: 'Club Campestre Bogotá',
        validUntil: new Date('2026-04-01'),
        discountPercent: 5,
        taxPercent: 19,
        subtotal: 0,
        discountAmount: 0,
        taxAmount: 0,
        total: 0,
        notes: 'Incluye montaje y desmontaje. Servicio completo de audio para ceremonia y recepción.',
        createdById: tenantAdmin.id,
        sentAt: new Date('2026-03-01'),
        acceptedAt: new Date('2026-03-05'),
      },
    });

    const cot001Items = [
      { type: QuoteItemType.RENTAL, sku: 'SPK-QSC-K12', description: 'Parlante QSC K12.2 (par)', quantity: 2, days: 1, unitPrice: 80000 },
      { type: QuoteItemType.RENTAL, sku: 'MIC-SM58', description: 'Micrófono Shure SM58', quantity: 4, days: 1, unitPrice: 25000 },
      { type: QuoteItemType.SERVICE, sku: null, description: 'Técnico de audio (8 horas)', quantity: 1, days: null, unitPrice: 180000 },
    ];

    let subtotal001 = 0;
    for (let i = 0; i < cot001Items.length; i++) {
      const it = cot001Items[i];
      const productId = it.sku ? products[it.sku]?.id ?? null : null;
      const base = it.quantity * it.unitPrice * (it.days ?? 1);
      const total = base;
      subtotal001 += total;
      await prisma.quoteItem.create({
        data: {
          tenantId: tenant.id,
          quoteId: cot001.id,
          type: it.type,
          productId,
          description: it.description,
          quantity: it.quantity,
          days: it.days ?? undefined,
          unitPrice: it.unitPrice,
          discount: 0,
          total,
          sortOrder: i,
        },
      });
    }
    const discountAmount001 = subtotal001 * 5 / 100;
    const taxAmount001 = (subtotal001 - discountAmount001) * 19 / 100;
    const total001 = subtotal001 - discountAmount001 + taxAmount001;
    await prisma.quote.update({
      where: { id: cot001.id },
      data: { subtotal: subtotal001, discountAmount: discountAmount001, taxAmount: taxAmount001, total: total001 },
    });
    cot001 = await prisma.quote.findUniqueOrThrow({ where: { id: cot001.id } });
  }
  console.log('✅ COT-001 created');

  // COT-002: Video Evento Corporativo Samsung - DRAFT
  let cot002 = await prisma.quote.findFirst({ where: { tenantId: tenant.id, number: 'COT-002' } });
  if (!cot002) {
    cot002 = await prisma.quote.create({
      data: {
        tenantId: tenant.id,
        number: 'COT-002',
        contactId: anaMartinez.id,
        title: 'Video Evento Corporativo Samsung',
        status: QuoteStatus.DRAFT,
        eventDate: new Date('2026-07-20'),
        eventLocation: 'Centro de Convenciones Ágora',
        validUntil: new Date('2026-04-15'),
        discountPercent: 0,
        taxPercent: 19,
        subtotal: 0,
        discountAmount: 0,
        taxAmount: 0,
        total: 0,
        internalNotes: 'Cliente grande, considerar descuento corporativo.',
        createdById: tenantAdmin.id,
      },
    });

    const cot002Items = [
      { type: QuoteItemType.RENTAL, sku: 'CAM-SONY-A7III', description: 'Cámara Sony A7III + lentes', quantity: 2, days: 2, unitPrice: 150000 },
      { type: QuoteItemType.RENTAL, sku: 'LED-P3-1X1', description: 'Pantalla LED P3 Indoor 3x2m (6 módulos)', quantity: 6, days: 2, unitPrice: 200000 },
    ];

    let subtotal002 = 0;
    for (let i = 0; i < cot002Items.length; i++) {
      const it = cot002Items[i];
      const productId = it.sku ? products[it.sku]?.id ?? null : null;
      const base = it.quantity * it.unitPrice * (it.days ?? 1);
      subtotal002 += base;
      await prisma.quoteItem.create({
        data: {
          tenantId: tenant.id,
          quoteId: cot002.id,
          type: it.type,
          productId,
          description: it.description,
          quantity: it.quantity,
          days: it.days ?? undefined,
          unitPrice: it.unitPrice,
          discount: 0,
          total: base,
          sortOrder: i,
        },
      });
    }
    const taxAmount002 = subtotal002 * 19 / 100;
    const total002 = subtotal002 + taxAmount002;
    await prisma.quote.update({
      where: { id: cot002.id },
      data: { subtotal: subtotal002, taxAmount: taxAmount002, total: total002 },
    });
  }
  console.log('✅ COT-002 created');

  // FAC-001: Invoice from COT-001, status PAID
  const existingInvoice = await prisma.invoice.findFirst({ where: { tenantId: tenant.id, number: 'FAC-001' } });
  if (!existingInvoice) {
    const quoteItems001 = await prisma.quoteItem.findMany({ where: { quoteId: cot001.id }, orderBy: { sortOrder: 'asc' } });
    const fac001 = await prisma.invoice.create({
      data: {
        tenantId: tenant.id,
        number: 'FAC-001',
        quoteId: cot001.id,
        contactId: anaMartinez.id,
        status: InvoiceStatus.PAID,
        issueDate: new Date('2026-03-06'),
        dueDate: new Date('2026-04-06'),
        subtotal: cot001.subtotal,
        discountAmount: cot001.discountAmount,
        taxPercent: cot001.taxPercent,
        taxAmount: cot001.taxAmount,
        total: cot001.total,
        paidAmount: cot001.total,
        notes: 'Pago recibido en su totalidad.',
        createdById: tenantAdmin.id,
      },
    });

    for (let i = 0; i < quoteItems001.length; i++) {
      const qi = quoteItems001[i];
      await prisma.invoiceItem.create({
        data: {
          tenantId: tenant.id,
          invoiceId: fac001.id,
          description: qi.description,
          quantity: qi.quantity * (qi.days ?? 1),
          unitPrice: qi.unitPrice,
          total: qi.total,
          sortOrder: i,
        },
      });
    }

    await prisma.payment.create({
      data: {
        tenantId: tenant.id,
        invoiceId: fac001.id,
        amount: Number(cot001.total),
        method: PaymentMethod.BANK_TRANSFER,
        reference: 'TRF-2026-0310-001',
        notes: 'Transferencia bancaria Bancolombia',
        paidAt: new Date('2026-03-10'),
        createdById: tenantAdmin.id,
      },
    });
  }
  console.log('✅ FAC-001 created');

  // ── Tenant Modules: Add calendar, tasks ───────────────────────────────────
  for (const moduleSlug of ['calendar', 'tasks']) {
    await prisma.tenantModule.upsert({
      where: { tenantId_moduleSlug: { tenantId: tenant.id, moduleSlug } },
      update: { isActive: true },
      create: { tenantId: tenant.id, moduleSlug, isActive: true },
    });
  }
  console.log('✅ Calendar & Tasks modules activated');

  // ── Email Templates ───────────────────────────────────────────────────────
  let tmpl1 = await prisma.emailTemplate.findFirst({ where: { tenantId: tenant.id, name: 'Confirmación de Reserva' } });
  if (!tmpl1) {
    tmpl1 = await prisma.emailTemplate.create({
      data: {
        tenantId: tenant.id,
        name: 'Confirmación de Reserva',
        subject: 'Confirmación - {{eventTitle}}',
        body: `<h2>Hola {{firstName}},</h2><p>Queremos confirmar tu reserva para <strong>{{eventTitle}}</strong> el día <strong>{{eventDate}}</strong>.</p><p>Estamos emocionados de trabajar contigo. Cualquier consulta, estamos a tu disposición.</p><p>Saludos,<br/>{{companyName}}</p>`,
        variables: ['firstName', 'lastName', 'eventTitle', 'eventDate', 'companyName'],
        isActive: false,
      },
    });
  }

  let tmpl2 = await prisma.emailTemplate.findFirst({ where: { tenantId: tenant.id, name: 'Seguimiento Post-Evento' } });
  if (!tmpl2) {
    tmpl2 = await prisma.emailTemplate.create({
      data: {
        tenantId: tenant.id,
        name: 'Seguimiento Post-Evento',
        subject: '¿Cómo estuvo todo, {{firstName}}?',
        body: `<h2>Hola {{firstName}},</h2><p>Esperamos que tu evento haya sido un éxito. Nos encantaría saber tu opinión sobre nuestros servicios.</p><p>¿Podrías compartir tu experiencia con nosotros?</p><p>Gracias,<br/>{{companyName}}</p>`,
        variables: ['firstName', 'companyName'],
        isActive: false,
      },
    });
  }
  console.log('✅ Email templates created');

  // ── Calendar Events ───────────────────────────────────────────────────────
  const now = new Date();
  const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const oneMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const anaMartinezContact = contacts['Ana Martínez'];

  let eventBoda = await prisma.event.findFirst({ where: { tenantId: tenant.id, title: 'Boda Rodríguez-García' } });
  if (!eventBoda) {
    eventBoda = await prisma.event.create({
      data: {
        tenantId: tenant.id,
        title: 'Boda Rodríguez-García',
        description: 'Boda completa con cobertura audiovisual, iluminación y sonido.',
        type: 'WEDDING',
        status: 'CONFIRMED',
        contactId: anaMartinezContact.id,
        startDate: new Date(twoWeeks.getFullYear(), twoWeeks.getMonth(), twoWeeks.getDate(), 16, 0),
        endDate: new Date(twoWeeks.getFullYear(), twoWeeks.getMonth(), twoWeeks.getDate(), 23, 0),
        setupDate: new Date(twoWeeks.getFullYear(), twoWeeks.getMonth(), twoWeeks.getDate() - 1, 9, 0),
        teardownDate: new Date(twoWeeks.getFullYear(), twoWeeks.getMonth(), twoWeeks.getDate() + 1, 10, 0),
        location: 'Club Campestre Bogotá',
        address: 'Cra. 14 #198-20, Bogotá',
        color: '#EC4899',
        budget: 2500000,
        notes: 'Ceremonia religiosa + recepción. Cliente VIP.',
        assignedToId: tenantAdmin.id,
        createdById: tenantAdmin.id,
      },
    });
  }

  let eventTechco = await prisma.event.findFirst({ where: { tenantId: tenant.id, title: 'Lanzamiento Producto TechCo' } });
  if (!eventTechco) {
    eventTechco = await prisma.event.create({
      data: {
        tenantId: tenant.id,
        title: 'Lanzamiento Producto TechCo',
        description: 'Evento corporativo de lanzamiento con transmisión en vivo.',
        type: 'CORPORATE',
        status: 'TENTATIVE',
        startDate: new Date(oneMonth.getFullYear(), oneMonth.getMonth(), oneMonth.getDate(), 10, 0),
        endDate: new Date(oneMonth.getFullYear(), oneMonth.getMonth(), oneMonth.getDate(), 18, 0),
        location: 'Centro de Convenciones Ágora',
        address: 'Cl. 24 #38-47, Bogotá',
        color: '#3B82F6',
        budget: 5000000,
        assignedToId: tenantAdmin.id,
        createdById: tenantAdmin.id,
      },
    });
  }

  let eventFestival = await prisma.event.findFirst({ where: { tenantId: tenant.id, title: 'Festival de Música Parque' } });
  if (!eventFestival) {
    eventFestival = await prisma.event.create({
      data: {
        tenantId: tenant.id,
        title: 'Festival de Música Parque',
        description: 'Festival al aire libre con múltiples escenarios.',
        type: 'CONCERT',
        status: 'COMPLETED',
        startDate: new Date(pastDate.getFullYear(), pastDate.getMonth(), pastDate.getDate(), 14, 0),
        endDate: new Date(pastDate.getFullYear(), pastDate.getMonth(), pastDate.getDate(), 22, 0),
        location: 'Parque Simón Bolívar',
        address: 'Bogotá, Colombia',
        color: '#8B5CF6',
        budget: 8000000,
        createdById: tenantAdmin.id,
      },
    });
  }
  console.log('✅ Calendar events created');

  // ── Boards & Tasks ────────────────────────────────────────────────────────
  let boardBoda = await prisma.board.findFirst({ where: { tenantId: tenant.id, name: 'Boda Rodríguez - Logística' } });
  if (!boardBoda) {
    boardBoda = await prisma.board.create({
      data: {
        tenantId: tenant.id,
        name: 'Boda Rodríguez - Logística',
        description: 'Tablero de logística y coordinación para la boda',
        eventId: eventBoda.id,
        createdById: tenantAdmin.id,
      },
    });
    const col1 = await prisma.boardColumn.create({ data: { boardId: boardBoda.id, name: 'Por Hacer', color: '#64748B', sortOrder: 0 } });
    const col2 = await prisma.boardColumn.create({ data: { boardId: boardBoda.id, name: 'En Proceso', color: '#F59E0B', sortOrder: 1 } });
    const col3 = await prisma.boardColumn.create({ data: { boardId: boardBoda.id, name: 'Listo', color: '#10B981', sortOrder: 2 } });

    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardBoda.id, columnId: col1.id, title: 'Confirmar lista de equipos de audio', priority: 'HIGH', dueDate: new Date(twoWeeks.getTime() - 7 * 24 * 60 * 60 * 1000), checklistItems: [{ id: '1', text: 'Parlantes QSC K12.2 x2', completed: true }, { id: '2', text: 'Micrófonos SM58 x4', completed: false }, { id: '3', text: 'Consola digital', completed: false }], tags: ['audio', 'equipos'], createdById: tenantAdmin.id, sortOrder: 0 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardBoda.id, columnId: col1.id, title: 'Coordinar transporte de equipos', priority: 'MEDIUM', dueDate: new Date(twoWeeks.getTime() - 3 * 24 * 60 * 60 * 1000), tags: ['logística'], createdById: tenantAdmin.id, sortOrder: 1 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardBoda.id, columnId: col2.id, title: 'Preparar playlist de ceremonia', priority: 'MEDIUM', assignedToId: tenantAdmin.id, checklistItems: [{ id: '1', text: 'Música entrada novia', completed: true }, { id: '2', text: 'Música salida', completed: false }], tags: ['música'], createdById: tenantAdmin.id, sortOrder: 0 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardBoda.id, columnId: col3.id, title: 'Firma de contrato y anticipo', priority: 'URGENT', completedAt: new Date(), tags: ['admin'], createdById: tenantAdmin.id, sortOrder: 0 } });
  }

  let boardGeneral = await prisma.board.findFirst({ where: { tenantId: tenant.id, name: 'Tareas Generales' } });
  if (!boardGeneral) {
    boardGeneral = await prisma.board.create({
      data: {
        tenantId: tenant.id,
        name: 'Tareas Generales',
        description: 'Tablero de tareas generales del equipo',
        createdById: tenantAdmin.id,
      },
    });
    const gCol1 = await prisma.boardColumn.create({ data: { boardId: boardGeneral.id, name: 'Pendiente', color: '#64748B', sortOrder: 0 } });
    const gCol2 = await prisma.boardColumn.create({ data: { boardId: boardGeneral.id, name: 'En Progreso', color: '#F59E0B', sortOrder: 1 } });
    await prisma.boardColumn.create({ data: { boardId: boardGeneral.id, name: 'Revisión', color: '#6366F1', sortOrder: 2 } });
    const gCol4 = await prisma.boardColumn.create({ data: { boardId: boardGeneral.id, name: 'Completado', color: '#10B981', sortOrder: 3 } });

    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardGeneral.id, columnId: gCol1.id, title: 'Actualizar catálogo de productos en web', priority: 'LOW', tags: ['marketing'], createdById: tenantAdmin.id, sortOrder: 0 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardGeneral.id, columnId: gCol1.id, title: 'Revisar cotizaciones vencidas del trimestre', priority: 'HIGH', dueDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), tags: ['ventas'], createdById: tenantAdmin.id, sortOrder: 1 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardGeneral.id, columnId: gCol2.id, title: 'Inventario físico bodega principal', priority: 'URGENT', assignedToId: tenantAdmin.id, dueDate: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000), checklistItems: [{ id: '1', text: 'Zona Audio', completed: true }, { id: '2', text: 'Zona Video', completed: false }, { id: '3', text: 'Estructura', completed: false }], tags: ['inventario'], createdById: tenantAdmin.id, sortOrder: 0 } });
    await prisma.task.create({ data: { tenantId: tenant.id, boardId: boardGeneral.id, columnId: gCol4.id, title: 'Capacitación equipo en nuevo software', priority: 'MEDIUM', completedAt: new Date(), tags: ['rrhh'], createdById: tenantAdmin.id, sortOrder: 0 } });
  }
  console.log('✅ Boards and tasks created');

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
