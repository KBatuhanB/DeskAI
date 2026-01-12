/**
 * Authentication Middleware
 * 
 * Protects routes and redirects unauthenticated users to login.
 * 
 * Protected routes:
 * - /dashboard/* - All dashboard pages
 * - /api/* - API routes (except public ones)
 * 
 * Public routes:
 * - /login - Login page
 * - /api/health - Health check
 * 
 * @module src/middleware
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Session cookie name (must match lib/auth/session.ts)
 */
const SESSION_COOKIE_NAME = 'desk_ai_session';

/**
 * Public routes that don't require authentication
 */
const PUBLIC_ROUTES = [
  '/login',
  '/api/health',
];

/**
 * Routes that should redirect to dashboard if already authenticated
 */
const AUTH_ROUTES = [
  '/login',
];

/**
 * Check if a path matches any of the given patterns
 */
function matchesRoute(path: string, routes: string[]): boolean {
  return routes.some(route => {
    if (route.endsWith('*')) {
      return path.startsWith(route.slice(0, -1));
    }
    return path === route;
  });
}

/**
 * Middleware function
 * Runs on every request to protected routes
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Get session cookie
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = !!sessionToken;
  
  // Allow public routes
  if (matchesRoute(pathname, PUBLIC_ROUTES)) {
    // If authenticated and trying to access login, redirect to dashboard
    if (isAuthenticated && matchesRoute(pathname, AUTH_ROUTES)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }
  
  // Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    if (!isAuthenticated) {
      // Store the attempted URL for redirect after login
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }
  
  // Protect API routes (except public ones)
  if (pathname.startsWith('/api') && !matchesRoute(pathname, PUBLIC_ROUTES)) {
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
  }
  
  // Allow request to proceed
  return NextResponse.next();
}

/**
 * Configure which routes the middleware should run on
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
