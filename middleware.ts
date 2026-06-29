import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

// Routes requiring at minimum STAFF role
const STAFF_ROUTES = [
  '/api/products',
  '/api/categories',
  '/api/variants',
  '/api/inventory',
  '/api/orders',
  '/api/discounts',
];

// Routes requiring ADMIN role
const ADMIN_ROUTES = [
  '/api/users',
  '/api/reports',
  '/api/inventory/import',
  '/api/inventory/audit',
  '/api/orders/refund', // matched by path prefix check below
];

// Public routes — no auth needed
const PUBLIC_ROUTES = [
  '/api/auth',
  '/api/products',  // GET only — handled in route handler
  '/api/categories', // GET only
  '/api/search',
  '/api/discounts/validate',
  '/api/checkout',
  '/api/webhooks',
];

export async function middleware(request: NextRequest) {
  const { pathname, method } = request.nextUrl as NextURL & { method?: string };
  const httpMethod = request.method;

  // Skip auth routes
  if (pathname.startsWith('/api/auth')) return NextResponse.next();
  // Skip webhook — verified by Stripe signature inside the handler
  if (pathname.startsWith('/api/webhooks')) return NextResponse.next();
  // Allow public GETs on catalogue endpoints
  if (
    httpMethod === 'GET' &&
    (pathname.startsWith('/api/products') ||
      pathname.startsWith('/api/categories') ||
      pathname.startsWith('/api/search'))
  ) {
    return NextResponse.next();
  }

  const isAdminRoute = ADMIN_ROUTES.some((r) => pathname.startsWith(r));
  const isStaffRoute = STAFF_ROUTES.some((r) => pathname.startsWith(r));

  if (!isAdminRoute && !isStaffRoute) return NextResponse.next();

  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const role = session.user?.role;

  if (isAdminRoute && role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (isStaffRoute && !['STAFF', 'ADMIN'].includes(role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
