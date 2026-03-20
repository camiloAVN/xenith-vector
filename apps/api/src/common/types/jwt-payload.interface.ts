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
