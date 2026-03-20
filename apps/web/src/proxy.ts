import { NextResponse, type NextRequest } from 'next/server';

// Public paths accessible without authentication
const PUBLIC_PATHS = ['/', '/login', '/plans', '/register', '/forgot-password'];

// Routes accessible only to logged-in users (with or without hasPaid)
// /payment is for unpaid users — must be reachable after signup
const AUTH_ONLY_PATHS = ['/payment'];

// Protected app routes — require auth AND hasPaid
const APP_PATHS = [
  '/dashboard',
  '/contacts',
  '/inventory',
  '/quotes',
  '/invoices',
  '/calendar',
  '/tasks',
  '/reports',
  '/rfid',
  '/email',
  '/settings',
  '/terceros',
  '/servicios',
  '/upgrade',
  '/notifications',
  '/proyectos',
];

function decodeJwtPayload(token: string): { isSuperAdmin?: boolean; hasPaid?: boolean; exp?: number } | null {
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
  const payload = token ? decodeJwtPayload(token) : null;

  // hasPaid defaults to true for old tokens that don't have the field (backward compat)
  const hasPaid = payload ? (payload.hasPaid !== false) : false;
  const isSuperAdmin = payload?.isSuperAdmin ?? false;

  const isPublic = PUBLIC_PATHS.some((p) =>
    p === '/' ? pathname === '/' : pathname.startsWith(p),
  );

  // Authenticated users hitting public routes → redirect away
  if (isPublic && authenticated) {
    // Unpaid users can freely browse public pages (landing, plans, login, etc.)
    // so they can change plan, logout, or reach the payment page
    if (!hasPaid && !isSuperAdmin) {
      return NextResponse.next();
    }
    const destination = isSuperAdmin ? '/admin' : '/dashboard';
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // /payment — must be logged in
  if (AUTH_ONLY_PATHS.some((p) => pathname.startsWith(p))) {
    if (!authenticated) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // App routes — require auth AND hasPaid
  const isAppPath = APP_PATHS.some((p) => pathname.startsWith(p));
  if (isAppPath) {
    if (!authenticated) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (!hasPaid && !isSuperAdmin) {
      return NextResponse.redirect(new URL('/payment', request.url));
    }
    return NextResponse.next();
  }

  // Admin routes — require super admin
  if (pathname.startsWith('/admin')) {
    if (!authenticated) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (!isSuperAdmin) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Unauthenticated user hitting any other protected route → /login
  if (!isPublic && !authenticated) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|.*\\..*).*)',  ],
};
