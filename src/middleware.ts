import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { Role } from './features/auth/types/auth.types';

/**
 * Route-to-Role Access Configuration Matrix
 *
 * Public routes:
 * - /
 * - /login
 *
 * Protected Dashboard routes:
 * - /dashboard (All authenticated roles: OWNER, ADMIN, EDITOR, VIEWER)
 * - /dashboard/incidents (All authenticated roles: VIEWER+)
 * - /dashboard/services (EDITOR+)
 * - /dashboard/settings (ADMIN+)
 * - /dashboard/billing (OWNER only)
 */

export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const { pathname } = req.nextUrl;

  // 1. Guard authenticated routes (/dashboard)
  if (pathname.startsWith('/dashboard')) {
    if (!token) {
      const url = new URL('/login', req.url);
      url.searchParams.set('callbackUrl', req.url);
      return NextResponse.redirect(url);
    }

    const role = (token.role as Role) || 'VIEWER';

    // 2. Enforce sub-path authorization rules
    if (pathname.startsWith('/dashboard/billing') && role !== 'OWNER') {
      return NextResponse.redirect(new URL('/dashboard?error=forbidden_owner_only', req.url));
    }

    if (pathname.startsWith('/dashboard/settings') && role !== 'ADMIN' && role !== 'OWNER') {
      return NextResponse.redirect(new URL('/dashboard?error=forbidden_admin_only', req.url));
    }

    if (pathname.startsWith('/dashboard/services') && role === 'VIEWER') {
      return NextResponse.redirect(new URL('/dashboard?error=forbidden_editor_only', req.url));
    }
  }

  // 3. Redirect authenticated users away from auth pages
  if (pathname === '/login' && token) {
    // Resolve organization slug dynamically if seeded
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login'],
};
