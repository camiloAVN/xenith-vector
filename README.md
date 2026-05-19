# Xenith Vector

Multi-tenant CRM + RFID SaaS platform. Monorepo with a NestJS API and Next.js frontend, built for managing contacts, inventory, quotes, projects, calendar, tasks and more — per tenant with RBAC and module feature flags.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack) + React 19 + Tailwind CSS 4 |
| Backend | NestJS 11 + Passport JWT |
| Database | PostgreSQL 16 via Prisma ORM |
| Cache / Sessions | Redis 7 |
| Package Manager | pnpm 9.15+ with workspaces |
| Orchestration | Turbo |

---

## Prerequisites

- **Node.js** >= 20.9.0
- **pnpm** >= 9.15.0 — `npm install -g pnpm`
- **Docker** + Docker Compose (for PostgreSQL and Redis)

---

## Getting Started

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd crm-rfid-saas
pnpm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/crm_rfid

# Redis
REDIS_URL=redis://localhost:6379

# JWT secrets (change in production)
JWT_SECRET=your-jwt-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001

# API port
PORT=3001
```

### 3. Start infrastructure (PostgreSQL + Redis)

```bash
docker compose -f docker/docker-compose.yml up -d
```

Verify containers are running:

```bash
docker compose -f docker/docker-compose.yml ps
```

### 4. Run database migrations and generate Prisma client

```bash
cd apps/api
pnpm prisma:generate   # Generate Prisma client
pnpm prisma:migrate    # Run migrations (creates tables)
pnpm prisma:seed       # Seed initial data (super admin, tenants, roles)
cd ../..
```

### 5. Start development servers

From the repo root, start everything in parallel:

```bash
pnpm dev
```

Or start each app individually:

```bash
# Terminal 1 — API (port 3001)
cd apps/api && pnpm dev

# Terminal 2 — Web (port 3000)
cd apps/web && pnpm dev
```

### 6. Open the app

| URL | Description |
|---|---|
| http://localhost:3000 | Frontend (tenant portal) |
| http://localhost:3000/admin | Super admin panel |
| http://localhost:3001/api | Backend API base path |

---

## Available Scripts

### Root (run from repo root)

```bash
pnpm dev          # Start all apps in parallel
pnpm build        # Build all apps
pnpm lint         # Lint all apps
pnpm type-check   # Type-check all apps
pnpm test         # Run all tests
pnpm clean        # Clean build artifacts
```

### API (`apps/api`)

```bash
pnpm dev                   # NestJS with hot reload
pnpm build                 # Compile TypeScript
pnpm start                 # Start compiled build
pnpm prisma:generate       # Regenerate Prisma client
pnpm prisma:migrate        # Run DB migrations (dev)
pnpm prisma:push           # Push schema without migrations
pnpm prisma:seed           # Seed database
pnpm prisma:studio         # Open Prisma Studio GUI (http://localhost:5555)
```

### Web (`apps/web`)

```bash
pnpm dev    # Next.js dev server with Turbopack on port 3000
pnpm build  # Production build
pnpm start  # Start production server
```

### Infrastructure

```bash
docker compose -f docker/docker-compose.yml up -d    # Start services
docker compose -f docker/docker-compose.yml down     # Stop services
docker compose -f docker/docker-compose.yml down -v  # Stop + delete volumes
```

---

## Project Structure

```
crm-rfid-saas/
├── apps/
│   ├── api/                          # NestJS backend (port 3001)
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Database schema
│   │   │   └── seed.ts               # Database seeder
│   │   └── src/
│   │       ├── main.ts               # Entry point — global prefix /api, port 3001
│   │       ├── app.module.ts
│   │       ├── common/               # Shared decorators and guards
│   │       │   ├── decorators/       # @Public, @CurrentUser, @CurrentTenantId, @SuperAdminOnly
│   │       │   └── guards/           # JwtAuthGuard, TenantGuard, SuperAdminGuard
│   │       ├── config/               # Env validation (class-validator)
│   │       ├── database/             # Prisma service
│   │       ├── core/                 # Core business modules
│   │       │   ├── auth/             # JWT login / refresh / logout
│   │       │   ├── users/            # Tenant-scoped user CRUD
│   │       │   ├── tenant/           # Tenant management
│   │       │   ├── roles/            # RBAC with JSON permissions
│   │       │   ├── notifications/    # In-app notifications
│   │       │   ├── super-admin/      # Super admin operations
│   │       │   └── module-registry/  # Per-tenant feature flags (TenantModule)
│   │       └── modules/              # Feature modules (tenant-scoped)
│   │           ├── crm/              # Contacts and leads
│   │           ├── inventory/        # Stock items, RFID tracking, repairs
│   │           ├── quotes/           # Quotes and invoices
│   │           ├── projects/         # Project management
│   │           ├── calendar/         # Events and scheduling
│   │           ├── tasks/            # Kanban tasks
│   │           ├── checklist/        # Checklists
│   │           ├── reports/          # Analytics and exports
│   │           ├── services/         # Service catalog
│   │           ├── packages/         # Package bundles
│   │           ├── vendors/          # Vendor / third-party management
│   │           ├── email/            # Email templates
│   │           └── pdf-template/     # PDF generation (pdfkit)
│   │
│   └── web/                          # Next.js frontend (port 3000)
│       └── src/
│           ├── app/
│           │   ├── (auth)/           # Public pages — login
│           │   ├── (dashboard)/      # Tenant portal (authenticated)
│           │   │   ├── dashboard/    # Home with module cards
│           │   │   ├── contacts/     # CRM — contacts
│           │   │   ├── leads/        # CRM — leads
│           │   │   ├── inventory/    # Inventory + RFID
│           │   │   ├── quotes/       # Quotes
│           │   │   ├── invoices/     # Invoices
│           │   │   ├── proyectos/    # Projects
│           │   │   ├── tasks/        # Kanban tasks
│           │   │   ├── calendar/     # Calendar
│           │   │   ├── checklist/    # Checklists
│           │   │   ├── reports/      # Reports and analytics
│           │   │   ├── servicios/    # Services
│           │   │   ├── paquetes/     # Packages
│           │   │   ├── terceros/     # Vendors
│           │   │   ├── rfid/         # RFID scanning
│           │   │   ├── users/        # User management
│           │   │   ├── profile/      # User profile
│           │   │   └── settings/     # Tenant settings (themes, etc.)
│           │   ├── (admin)/          # Super admin panel
│           │   │   ├── admin/        # Admin dashboard
│           │   │   └── tenants/      # Tenant management
│           │   ├── plans/            # Plan selection
│           │   └── register/         # Tenant registration
│           ├── components/           # Shared UI components
│           ├── hooks/                # Shared hooks (useApi, etc.)
│           ├── lib/                  # Core utilities
│           │   ├── api-client.ts     # apiGet/apiPost/apiPatch/apiDelete with auto token refresh
│           │   ├── auth.ts           # Token storage + JWT decode
│           │   └── module-loader.ts  # getActiveModules, hasModule, canActivateModule
│           ├── modules/              # Feature-specific components and hooks
│           │   ├── crm/
│           │   ├── inventory/
│           │   ├── quotes/
│           │   ├── projects/
│           │   ├── calendar/
│           │   ├── tasks/
│           │   ├── checklist/
│           │   ├── reports/
│           │   ├── notifications/
│           │   └── ...
│           ├── providers/
│           │   └── auth-provider.tsx # AuthContext — user (JwtPayload), login(), logout()
│           └── middleware.ts         # Route protection + auth cookie validation
│
├── packages/
│   ├── shared-types/                 # @xenith/shared-types — ApiResponse, PaginatedResponse, JwtPayload, MODULE_CATALOG
│   ├── shared-utils/                 # @xenith/shared-utils — generateSlug, formatDate, paginate
│   ├── tsconfig/                     # @xenith/tsconfig — base TS configs
│   └── eslint-config/               # @xenith/eslint-config — shared lint rules
│
├── docker/
│   └── docker-compose.yml            # PostgreSQL 16 + Redis 7
│
├── .env.example                      # Environment variable template
├── package.json                      # Root workspace + turbo scripts
├── pnpm-workspace.yaml               # pnpm workspaces config
└── turbo.json                        # Turbo pipeline config
```

---

## Architecture Overview

### Multi-Tenancy

Every request goes through two global guards:

1. **`JwtAuthGuard`** — validates the JWT and attaches the payload to `request.user`
2. **`TenantGuard`** — extracts `tenantId` from the payload and isolates all DB queries

Super admins (`isSuperAdmin: true`) have `tenantId: null` in the token and bypass tenant isolation.

### JWT Payload

```typescript
{
  sub: string;           // userId
  tenantId: string | null;
  role: string;
  isSuperAdmin: boolean;
  modules: string[];     // active module slugs for the tenant
}
```

### Module Feature Flags

Modules are toggled per tenant via `TenantModule` records in the database. The frontend reads `user.modules[]` from the JWT to render the sidebar and wraps module pages in `<ModuleGate moduleSlug="...">` — unauthorized tenants are redirected to `/upgrade`.

### Tenant Plans

```
STARTER | BUSINESS | AUDIOVISUAL_PRO | WEDDING_SUITE | ENTERPRISE
```

### Token Flow

```
login → saveTokens() → localStorage + document.cookie (access-token)
     → middleware reads cookie → protects routes
     → 401 → refreshAccessToken() → on failure → redirect /login
```

---

## Database Models (key)

| Model | Description |
|---|---|
| `Tenant` | Top-level entity, has a plan and status |
| `TenantModule` | Feature flag per tenant (`tenantId + moduleSlug` unique) |
| `User` | Belongs to a tenant; unique on `(tenantId, email)` |
| `Role` | RBAC role with JSON `permissions`; unique on `(tenantId, slug)` |
| `RefreshToken` | Issued tokens for revocation |
| `AuditLog` | Immutable audit trail indexed on `(tenantId, createdAt)` |

---

## Environment Variables Reference

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/crm_rfid` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | Access token signing secret | — |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | — |
| `NEXT_PUBLIC_API_URL` | API base URL (used by frontend) | `http://localhost:3001` |
| `PORT` | API port | `3001` |
