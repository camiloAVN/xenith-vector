import type { JwtPayload } from '@xenith/shared-types';

const ACCESS_TOKEN_KEY = 'access-token';
const REFRESH_TOKEN_KEY = 'refresh-token';

// ─── Storage helpers ──────────────────────────────────────────────────────────

function isClient(): boolean {
  return typeof window !== 'undefined';
}

export function getAccessToken(): string | null {
  if (!isClient()) return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (!isClient()) return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  if (!isClient()) return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  // Also persist in a cookie so Next.js middleware can read it
  document.cookie = `access-token=${accessToken}; path=/; SameSite=Lax`;
}

export function clearTokens(): void {
  if (!isClient()) return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  document.cookie = 'access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
}

// ─── JWT decode (no signature verification — client-side read only) ───────────

export function getDecodedToken(): JwtPayload | null {
  const token = getAccessToken();
  if (!token) return null;
  try {
    const [, payload] = token.split('.');
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  const decoded = getDecodedToken();
  if (!decoded) return false;
  const exp = (decoded as JwtPayload & { exp?: number }).exp;
  if (!exp) return true;
  return Date.now() < exp * 1000;
}

export function getUserFromToken(): JwtPayload | null {
  if (!isAuthenticated()) return null;
  return getDecodedToken();
}

export function logout(): void {
  clearTokens();
  if (isClient()) window.location.href = '/login';
}
