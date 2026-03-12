export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string | null;
  role: string;
  isSuperAdmin: boolean;
  modules: string[];
}
