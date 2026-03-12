// ─── Generic API types ────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  meta?: object;
  errors?: string[];
}

export interface PaginatedMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
  tenantSlug?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string | null;
  role: string;
  isSuperAdmin: boolean;
  modules: string[];
}

// ─── Tenant ───────────────────────────────────────────────────────────────────

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  logoUrl: string | null;
  createdAt: string;
}

export interface TenantModuleInfo {
  id: string;
  moduleSlug: string;
  isActive: boolean;
  activatedAt: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  tenantId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  isSuperAdmin: boolean;
  role: { name: string; slug: string };
}

// ─── CRM ─────────────────────────────────────────────────────────────────────

export interface Company {
  id: string;
  tenantId: string;
  name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  address: string | null;
  nit: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { contacts: number };
}

export interface Contact {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  companyId: string | null;
  company: Company | null;
  source: string;
  tags: string[];
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: string;
  tenantId: string;
  title: string;
  contactId: string;
  contact: Contact;
  assignedToId: string | null;
  assignedTo: { firstName: string; lastName: string } | null;
  stage: string;
  score: number;
  estimatedValue: number | null;
  source: string;
  notes: string | null;
  expectedCloseDate: string | null;
  wonAt: string | null;
  lostAt: string | null;
  lostReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  type: string;
  title: string;
  description: string | null;
  userId: string;
  user: { firstName: string; lastName: string };
  contactId: string | null;
  leadId: string | null;
  dealId: string | null;
  scheduledAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface LeadStats {
  total: number;
  byStage: Record<string, number>;
  pipelineValue: number;
  conversionRate: number;
}

// ─── Inventory ────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  children?: Category[];
  _count?: { products: number };
}

export interface Product {
  id: string;
  tenantId: string;
  sku: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  category: Category | null;
  imageUrl: string | null;
  dailyRentalPrice: number | null;
  replacementValue: number | null;
  minStock: number;
  isActive: boolean;
  createdAt: string;
  _count?: { stockItems: number };
  stock?: { total: number; available: number; rented: number; maintenance: number };
}

export interface Location {
  id: string;
  tenantId: string;
  name: string;
  type: string;
  parentId: string | null;
  address: string | null;
  hasRfidReader: boolean;
  isActive: boolean;
  children?: Location[];
  _count?: { stockItems: number };
}

export interface StockItem {
  id: string;
  tenantId: string;
  productId: string;
  product?: Product;
  serialNumber: string | null;
  barcode: string | null;
  locationId: string | null;
  location?: Location;
  status: string;
  condition: string;
  notes: string | null;
  acquiredAt: string | null;
  lastMovementAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  tenantId: string;
  type: string;
  stockItemId: string;
  stockItem?: StockItem;
  fromLocationId: string | null;
  fromLocation?: Location;
  toLocationId: string | null;
  toLocation?: Location;
  userId: string;
  user?: { firstName: string; lastName: string };
  eventReference: string | null;
  notes: string | null;
  createdAt: string;
}

export interface InventoryStats {
  totalProducts: number;
  totalItems: number;
  availableItems: number;
  rentedItems: number;
  maintenanceItems: number;
  lowStockProducts: Product[];
}

// ─── Quotes ───────────────────────────────────────────────────────────────────

export interface Quote {
  id: string;
  tenantId: string;
  number: string;
  title: string;
  contactId: string;
  contact?: Contact;
  dealId: string | null;
  status: string;
  eventDate: string | null;
  eventLocation: string | null;
  validUntil: string | null;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  notes: string | null;
  internalNotes: string | null;
  sentAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  items?: QuoteItem[];
  createdBy?: { firstName: string; lastName: string };
  createdAt: string;
  updatedAt: string;
}

export interface QuoteItem {
  id: string;
  quoteId: string;
  type: string;
  productId: string | null;
  product?: Product;
  description: string;
  quantity: number;
  days: number | null;
  unitPrice: number;
  discount: number;
  total: number;
  sortOrder: number;
}

export interface Invoice {
  id: string;
  tenantId: string;
  number: string;
  quoteId: string | null;
  quote?: { number: string; title: string };
  contactId: string;
  contact?: Contact;
  status: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  notes: string | null;
  items?: InvoiceItem[];
  payments?: Payment[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  sortOrder: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: string;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  createdAt: string;
}

export interface QuoteStats {
  totalQuotes: number;
  draftCount: number;
  sentCount: number;
  acceptedCount: number;
  rejectedCount: number;
  totalAcceptedValue: number;
  averageQuoteValue: number;
  conversionRate: number;
}

export interface InvoiceStats {
  totalInvoices: number;
  totalBilled: number;
  totalCollected: number;
  pending: number;
  overdueCount: number;
}

// ─── Module catalog ───────────────────────────────────────────────────────────

export interface ModuleCatalogItem {
  slug: string;
  name: string;
  description: string;
  icon: string;
  route: string;
  dependencies: string[];
}

export const MODULE_CATALOG: ModuleCatalogItem[] = [
  { slug: 'crm', name: 'CRM', description: 'Contactos, leads, pipeline de ventas', icon: 'Users', route: '/contacts', dependencies: [] },
  { slug: 'inventory', name: 'Inventario', description: 'Productos, stock, movimientos', icon: 'Package', route: '/inventory', dependencies: [] },
  { slug: 'rfid', name: 'RFID', description: 'Tracking automático con lectores RFID', icon: 'Radio', route: '/rfid', dependencies: ['inventory'] },
  { slug: 'quotes', name: 'Cotizaciones', description: 'Cotizaciones y propuestas comerciales', icon: 'FileText', route: '/quotes', dependencies: ['crm'] },
  { slug: 'invoices', name: 'Facturación', description: 'Facturas y tracking de pagos', icon: 'Receipt', route: '/invoices', dependencies: ['quotes'] },
  { slug: 'email', name: 'Correos', description: 'Campañas de email y seguimiento', icon: 'Mail', route: '/email', dependencies: ['crm'] },
  { slug: 'calendar', name: 'Calendario', description: 'Eventos, reservas y timeline', icon: 'Calendar', route: '/calendar', dependencies: [] },
  { slug: 'tasks', name: 'Tareas', description: 'Tableros Kanban y checklists', icon: 'CheckSquare', route: '/tasks', dependencies: [] },
  { slug: 'reports', name: 'Reportes', description: 'Dashboards y analytics', icon: 'BarChart3', route: '/reports', dependencies: [] },
];
