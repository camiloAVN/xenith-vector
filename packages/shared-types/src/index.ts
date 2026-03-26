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
  isOwner: boolean;
  hasPaid: boolean;
  modules: string[];
  modulePermissions: Record<string, { view: boolean; edit: boolean }>;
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
  projectId: string | null;
  project?: { id: string; title: string } | null;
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
  vendorServiceId: string | null;
  vendorId: string | null;
  vendor?: { id: string; businessName: string; tradeName: string | null } | null;
  vendorService?: { id: string; name: string; category: string } | null;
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

  { slug: 'reports', name: 'Reportes', description: 'Dashboards y analytics', icon: 'BarChart3', route: '/reports', dependencies: [] },
  { slug: 'terceros', name: 'Terceros', description: 'Proveedores y servicios externos', icon: 'Handshake', route: '/terceros', dependencies: [] },
  { slug: 'servicios', name: 'Servicios', description: 'Catálogo de servicios propios', icon: 'Briefcase', route: '/servicios', dependencies: [] },
  { slug: 'proyectos', name: 'Proyectos', description: 'Gestión de proyectos y equipos', icon: 'FolderKanban', route: '/proyectos', dependencies: [] },
  { slug: 'paquetes', name: 'Paquetes', description: 'Paquetes predeterminados de productos y servicios', icon: 'Boxes', route: '/paquetes', dependencies: ['quotes'] },
  { slug: 'checklist', name: 'Checklist', description: 'Rider de eventos: listado de ítems por proyecto', icon: 'ClipboardList', route: '/checklist', dependencies: ['quotes'] },
];

// ─── Projects ─────────────────────────────────────────────────────────────────

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: 'MANAGER' | 'MEMBER';
  joinedAt: string;
  user: { id: string; firstName: string; lastName: string; avatarUrl: string | null; email: string };
}

export interface Project {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  status: 'PLANNING' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  budget: number | null;
  budgetSpent: number | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  color: string | null;
  tags: string[];
  notes: string | null;
  managerId: string;
  manager: { id: string; firstName: string; lastName: string; avatarUrl: string | null };
  createdById: string;
  createdBy: { id: string; firstName: string; lastName: string };
  members: ProjectMember[];
  _count: { members: number };
  createdAt: string;
  updatedAt: string;
}

export interface ProjectStats {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  overdue: number;
}

export type ProjectTaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';

export interface ProjectTask {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string | null;
  status: ProjectTaskStatus;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  position: number;
  assigneeId: string | null;
  reporterId: string;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  tags: string[];
  notes: string | null;
  assignee: { id: string; firstName: string; lastName: string; avatarUrl: string | null; email: string } | null;
  reporter: { id: string; firstName: string; lastName: string };
  project?: { id: string; title: string; color: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTaskStats {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  overdue: number;
}

// ─── Packages ─────────────────────────────────────────────────────────────────

export type PackageItemType = 'PRODUCT' | 'SERVICE' | 'CUSTOM';

export interface PackageItem {
  id: string;
  packageId: string;
  tenantId: string;
  type: PackageItemType;
  productId: string | null;
  serviceId: string | null;
  product: { id: string; name: string; sku: string; dailyRentalPrice: number | null } | null;
  service: { id: string; name: string; category: string } | null;
  description: string;
  quantity: number;
  days: number | null;
  unitPrice: number;
  sortOrder: number;
  createdAt: string;
}

export interface Package {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  notes: string | null;
  isActive: boolean;
  createdById: string;
  createdBy: { id: string; firstName: string; lastName: string };
  items: PackageItem[];
  _count: { items: number };
  createdAt: string;
  updatedAt: string;
}

export interface PackageStats {
  total: number;
  active: number;
}

// ─── Checklist ────────────────────────────────────────────────────────────────

export interface ChecklistItem {
  id: string;
  checklistId: string;
  type: string;
  description: string;
  quantity: number;
  days: number | null;
  notes: string | null;
  isChecked: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Checklist {
  id: string;
  tenantId: string;
  quoteId: string;
  projectId: string | null;
  title: string;
  eventDate: string | null;
  eventLocation: string | null;
  notes: string | null;
  createdById: string;
  createdBy: { id: string; firstName: string; lastName: string };
  quote: { id: string; number: string; title: string };
  project: { id: string; title: string } | null;
  items: ChecklistItem[];
  _count: { items: number };
  createdAt: string;
  updatedAt: string;
}

// ─── Email ────────────────────────────────────────────────────────────────────

export interface EmailTemplate {
  id: string;
  tenantId: string;
  name: string;
  subject: string;
  body: string;
  variables: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailCampaign {
  id: string;
  tenantId: string;
  name: string;
  templateId: string;
  template?: EmailTemplate;
  status: string;
  segmentFilter: Record<string, unknown>;
  scheduledAt: string | null;
  sentAt: string | null;
  totalRecipients: number;
  sentCount: number;
  openedCount: number;
  createdAt: string;
}

export interface EmailLog {
  id: string;
  contactId: string;
  contact?: Contact;
  to: string;
  subject: string;
  status: string;
  sentAt: string | null;
  openedAt: string | null;
  createdAt: string;
}

// ─── Calendar ─────────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  type: string;
  contactId: string | null;
  contact?: Contact;
  quoteId: string | null;
  startDate: string;
  endDate: string;
  setupDate: string | null;
  teardownDate: string | null;
  location: string | null;
  address: string | null;
  status: string;
  color: string | null;
  budget: number | null;
  notes: string | null;
  assignedToId: string | null;
  assignedTo?: { firstName: string; lastName: string };
  equipment?: EventEquipmentItem[];
  boards?: Board[];
  createdAt: string;
}

export interface EventEquipmentItem {
  id: string;
  eventId: string;
  stockItemId: string;
  stockItem?: StockItem;
  checkedOutAt: string | null;
  returnedAt: string | null;
  conditionOnReturn: string | null;
}

export interface EventStats {
  total: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  thisMonth: number;
  nextMonth: number;
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

export interface Board {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  eventId: string | null;
  event?: { title: string };
  isArchived: boolean;
  columns?: BoardColumn[];
  _count?: { tasks: number };
  createdAt: string;
}

export interface BoardColumn {
  id: string;
  boardId: string;
  name: string;
  color: string | null;
  sortOrder: number;
  tasks?: Task[];
}

export interface Task {
  id: string;
  tenantId: string;
  boardId: string;
  columnId: string;
  title: string;
  description: string | null;
  assignedToId: string | null;
  assignedTo?: { firstName: string; lastName: string };
  priority: string;
  dueDate: string | null;
  completedAt: string | null;
  sortOrder: number;
  checklistItems: { id: string; text: string; completed: boolean }[];
  tags: string[];
  _count?: { comments: number };
  createdAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  user?: { firstName: string; lastName: string; avatarUrl: string | null };
  content: string;
  createdAt: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  overdue: number;
  byPriority: Record<string, number>;
}

// ─── Vendors (Terceros) ───────────────────────────────────────────────────────

export interface Vendor {
  id: string;
  tenantId: string;
  businessName: string;
  tradeName: string | null;
  nit: string | null;
  legalType: string;
  taxRegime: string;
  contactName: string;
  contactPhone: string | null;
  contactPhone2: string | null;
  contactEmail: string | null;
  whatsapp: string | null;
  address: string | null;
  city: string | null;
  department: string | null;
  website: string | null;
  bankName: string | null;
  bankAccountType: string | null;
  bankAccountNumber: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  services?: VendorService[];
  _count?: { services: number };
}

export interface VendorService {
  id: string;
  tenantId: string;
  vendorId: string;
  vendor?: { id: string; businessName: string; tradeName: string | null };
  name: string;
  category: string;
  description: string | null;
  unitPrice: string | null;
  priceUnit: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Services (Servicios propios) ─────────────────────────────────────────────

export interface Service {
  id: string;
  tenantId: string;
  name: string;
  category: string;
  description: string | null;
  unitPrice: number;
  priceUnit: string;
  minDuration: number | null;
  maxDuration: number | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceStats {
  total: number;
  active: number;
  inactive: number;
  byCategory: Record<string, number>;
}
