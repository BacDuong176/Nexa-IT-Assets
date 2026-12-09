import { NextResponse, type NextRequest } from 'next/server';
import { getRequestUser } from '@/lib/current-user';

const publicRoutes = new Set(['/api/auth/login', '/api/auth/logout', '/api/branding/logo', '/api/health']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith('/api/') && !['GET','HEAD','OPTIONS'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const expected = process.env.NEXA_PUBLIC_ORIGIN || request.nextUrl.origin;
    if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== expected)) {
      return NextResponse.json({ error: 'Nguồn yêu cầu không hợp lệ.' }, { status: 403 });
    }
  }
  if (publicRoutes.has(pathname)) return NextResponse.next();
  const user = await getRequestUser(request);
  if (user && ['ADMIN','TECHNICIAN'].includes(user.role)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: 401 });
  const login = new URL('/login', process.env.NEXA_PUBLIC_ORIGIN || request.url);
  login.searchParams.set('from', pathname + request.nextUrl.search);
  const response = NextResponse.redirect(login);
  response.cookies.delete('itam-session');
  return response;
}

export const config = {
  matcher: ['/dashboard/:path*', '/assets/:path*', '/software/:path*', '/assignments/:path*', '/maintenance/:path*', '/employees/:path*', '/locations/:path*', '/reports/:path*', '/settings/:path*', '/403', '/404', '/api/:path*'],
};

