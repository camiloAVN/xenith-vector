import { NextResponse, type NextRequest } from 'next/server';

// '/' is the public landing page — must be accessible without authentication
const PUBLIC_PATHS = ['/', '/login', '/register', '/forgot-password'];

function decodeJwtPayload(token: string): { isSuperAdmin?: boolean; exp?: number } | null {
  try {
    const [, payload] = token.split('.');
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTokenValid(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (!payload.exp) return true;
  return Date.now() < payload.exp * 1000;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access-token')?.value;
  const authenticated = token ? isTokenValid(token) : false;

  const isPublic = PUBLIC_PATHS.some((p) =>
    p === '/' ? pathname === '/' : pathname.startsWith(p),
  );

  // Authenticated user hitting a public route → redirect away
  if (isPublic && authenticated) {
    const payload = token ? decodeJwtPayload(token) : null;
    const destination = payload?.isSuperAdmin ? '/admin' : '/dashboard';
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // Unauthenticated user hitting a protected route → /login
  if (!isPublic && !authenticated) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Admin routes require super admin
  if (pathname.startsWith('/admin') && authenticated) {
    const payload = token ? decodeJwtPayload(token) : null;
    if (!payload?.isSuperAdmin) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|.*\\..*).*)',  ],
};
