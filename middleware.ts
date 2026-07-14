import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

// Routes requiring at minimum STAFF role.
// NOTE: /api/orders is handled separately below — it needs per-request,
// ownership-aware logic (a customer may GET their own orders) rather than a
// blanket role gate.
const STAFF_ROUTES = [
  '/api/products',
  '/api/categories',
  '/api/variants',
  '/api/inventory',
  '/api/discounts',
];

// Routes requiring ADMIN role
const ADMIN_ROUTES = ['/api/users', '/api/reports', '/api/inventory/import', '/api/inventory/audit'];

// Method-aware public exceptions inside otherwise-gated route groups.
const PUBLIC_EXCEPTIONS: { method: string; path: string }[] = [
  { method: 'POST', path: '/api/users' }, // customer self-registration (FR-CS-20)
  { method: 'POST', path: '/api/discounts/validate' }, // checkout discount lookup (FR-CS-18)
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const httpMethod = request.method;

  // Skip auth routes
  if (pathname.startsWith('/api/auth')) return NextResponse.next();
  // Skip webhook — verified by Stripe signature inside the handler
  if (pathname.startsWith('/api/webhooks')) return NextResponse.next();
  // Skip guest-accessible checkout endpoints (FR-CS-17)
  if (pathname.startsWith('/api/checkout')) return NextResponse.next();
  // Allow public GETs on catalogue endpoints
  if (
    httpMethod === 'GET' &&
    (pathname.startsWith('/api/products') ||
      pathname.startsWith('/api/categories') ||
      pathname.startsWith('/api/search'))
  ) {
    return NextResponse.next();
  }
  // Method-aware exceptions (registration, discount validation)
  if (PUBLIC_EXCEPTIONS.some((r) => r.method === httpMethod && pathname.startsWith(r.path))) {
    return NextResponse.next();
  }

  // /api/orders: any authenticated user may reach these endpoints — route
  // handlers (see orders/route.ts, orders/[id]/route.ts) scope results to the
  // caller's own orders unless they're STAFF/ADMIN. Only the staff-management
  // actions below require an elevated role.
  if (pathname.startsWith('/api/orders')) {
    const session = await auth();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const role = session.user?.role;
    const isRefund = pathname.endsWith('/refund');
    const isStatusUpdate = pathname.endsWith('/status');

    // Refunds are Admin-only (FR-AD-17)
    if (isRefund && role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    // Fulfillment status updates require Staff or Admin
    if (isStatusUpdate && !['STAFF', 'ADMIN'].includes(role ?? '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.next();
  }

  const isAdminRoute = ADMIN_ROUTES.some((r) => pathname.startsWith(r));
  const isStaffRoute = !isAdminRoute && STAFF_ROUTES.some((r) => pathname.startsWith(r));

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
