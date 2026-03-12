export interface ApiResponse<T> {
  data: T;
  meta?: object;
  errors?: string[];
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginatedMeta;
}

// Auth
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
  tenantId: string | null;
  role: string;
  isSuperAdmin: boolean;
  modules: string[];
}

// Tenant
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  logoUrl: string | null;
  createdAt: string;
}

// TenantModule
export interface TenantModuleInfo {
  id: string;
  moduleSlug: string;
  isActive: boolean;
  activatedAt: string;
}

// User
export interface User {
  id: string;
  tenantId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  isSuperAdmin: boolean;
  role: {
    name: string;
    slug: string;
  };
}

// Module catalog (para UI)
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
