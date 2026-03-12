# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Xenith Vector** — a multi-tenant CRM + RFID SaaS platform. Monorepo with a NestJS API and Next.js frontend.

- Package manager: **pnpm** (v9.15.0+), workspaces + **Turbo** for orchestration
- Node.js: >= 20.9.0
- Language: TypeScript 5.7+

## Commands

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
pnpm prisma:generate       # Regenerate Prisma client
pnpm prisma:migrate        # Run DB migrations (dev)
pnpm prisma:push           # Push schema without migrations
pnpm prisma:seed           # Seed database
pnpm prisma:studio         # Open Prisma Studio GUI
```

### Web (`apps/web`)
```bash
pnpm dev    # Next.js with Turbopack on port 3000
pnpm build  # Production build
```

### Infrastructure
```bash
docker compose -f docker/docker-compose.yml up -d   # Start PostgreSQL + Redis
docker compose -f docker/docker-compose.yml down     # Stop services
```

## Architecture

### Monorepo Structure
```
apps/api/     NestJS backend (port 3001, base path /api)
apps/web/     Next.js frontend (port 3000)
packages/
  shared-types/    @xenith/shared-types — ApiResponse, PaginatedResponse, JwtPayload
  shared-utils/    @xenith/shared-utils — generateSlug, formatDate (es-MX), paginate
  tsconfig/        @xenith/tsconfig — base TS configs for nestjs/nextjs
  eslint-config/   @xenith/eslint-config — shared lint rules
```

### Backend (NestJS)

**Entry point:** `apps/api/src/main.ts` — global prefix `/api`, port 3001, global `JwtAuthGuard` + `TenantGuard` applied to all routes by default.

**Core modules** in `apps/api/src/core/`:
- `auth/` — JWT login/refresh/logout. Endpoints are `@Public()` to bypass the global JWT guard.
- `users/` — Tenant-scoped user CRUD with bcryptjs password hashing.
- `tenant/` — Tenant management (create, update, read).
- `roles/` — RBAC with JSON permissions field per role.
- `module-registry/` — Dynamic per-tenant feature activation via `TenantModule` records.

**Common utilities** in `apps/api/src/common/`:
- `@Public()` decorator — skips `JwtAuthGuard` for login/register endpoints.
- `@CurrentUser()` / `@CurrentTenantId()` — inject values from JWT payload into controllers.
- `@SuperAdminOnly()` — restricts route to users with `isSuperAdmin: true`.
- `JwtAuthGuard`, `TenantGuard`, `SuperAdminGuard` — applied globally or per-route.

**JWT payload shape** (`JwtPayload`):
```typescript
{ sub: string; tenantId: string | null; role: string; isSuperAdmin: boolean; modules: string[] }
```

### Database (Prisma + PostgreSQL)

Schema: `apps/api/prisma/schema.prisma`

Key models and relationships:
- **Tenant** — top-level entity; plans: `STARTER | BUSINESS | AUDIOVISUAL_PRO | WEDDING_SUITE | ENTERPRISE`
- **TenantModule** — toggleable feature flags per tenant (`tenantId + moduleSlug` unique)
- **User** — belongs to a Tenant; unique on `(tenantId, email)`; super admins have `tenantId = null`
- **Role** — belongs to a Tenant; `permissions` is a JSON field; unique on `(tenantId, slug)`
- **RefreshToken** — tracks issued tokens for revocation; indexed on `(userId, revokedAt)`
- **AuditLog** — immutable audit trail; indexed on `(tenantId, createdAt)`

All Prisma commands load env from the root `.env` via `dotenv -e ../../.env`.

### Frontend (Next.js App Router)

**Route groups** in `apps/web/src/app/`:
- `(auth)/` — public pages (login). No sidebar. Centered layout.
- `(dashboard)/` — authenticated tenant portal. Dynamic sidebar built from `user.modules[]` via `MODULE_CATALOG`.
- `(admin)/` — super-admin panel (violet accent). Fixed sidebar with tenant management.

**Key frontend files:**
- `src/lib/api-client.ts` — `apiGet/apiPost/apiPatch/apiDelete` with auto token injection and 401 refresh
- `src/lib/auth.ts` — token storage (localStorage + `access-token` cookie for middleware), JWT decode
- `src/lib/module-loader.ts` — `getActiveModules`, `hasModule`, `canActivateModule`
- `src/providers/auth-provider.tsx` — `AuthContext` with `user` (JwtPayload), `login()`, `logout()`
- `src/middleware.ts` — reads `access-token` cookie, protects routes, redirects unauthenticated to `/login` and admin routes to `/admin`
- `src/components/module-gate.tsx` — `<ModuleGate moduleSlug="crm">` wrapper; redirects to `/upgrade` if module not active

**URL structure:**
- `/` → `app/page.tsx` → redirects to `/dashboard`
- `/dashboard` → `(dashboard)/dashboard/page.tsx` — dashboard home with module cards
- `/contacts`, `/inventory`, `/quotes`, etc. — module pages wrapped in `<ModuleGate>`
- `/admin` — super admin dashboard (tenant stats)
- `/admin/tenants` — tenant list with create modal + suspend/reactivate actions
- `/admin/tenants/[id]` — tenant detail with module toggle switches

**`MODULE_CATALOG`** is defined in `packages/shared-types/src/index.ts` and is the single source of truth for module slugs, names, icons, routes, and dependencies.

**Token flow:** login → `saveTokens()` stores in localStorage + `document.cookie` → middleware reads cookie → 401 responses trigger `refreshAccessToken()` → on failure, redirects to `/login`.

**Important:** `app/(dashboard)/page.tsx` and `app/page.tsx` both map to `/` (pre-existing route group conflict in Next.js). `app/page.tsx` takes precedence and redirects to `/dashboard`. Delete `app/(dashboard)/page.tsx` if Next.js throws a duplicate route error.

API URL configured via `NEXT_PUBLIC_API_URL` env variable.

### Multi-Tenancy Pattern

1. `JwtAuthGuard` validates the JWT and attaches payload to `request.user`.
2. `TenantGuard` extracts `tenantId` from `request.user` and enforces data isolation.
3. Super admins (`isSuperAdmin: true`) bypass tenant isolation (`tenantId: null` in token).
4. Use `@CurrentTenantId()` in controllers to get the active tenant ID from the request context.

## Environment

Copy `.env.example` → `.env` at the repo root. Required variables:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/crm_rfid
REDIS_URL=redis://localhost:6379
JWT_SECRET=...
JWT_REFRESH_SECRET=...
NEXT_PUBLIC_API_URL=http://localhost:3001
PORT=3001
```

Environment is validated at API startup via `apps/api/src/config/env.validation.ts` (class-validator); the app fails fast if variables are missing.
