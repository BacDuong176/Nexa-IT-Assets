import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const response = NextResponse.json({ success: true, message: 'Đăng xuất thành công.' });

  response.cookies.set('itam-session', '', {
    httpOnly: true,
    secure: process.env.NEXA_PUBLIC_ORIGIN?.startsWith('https:') ||
      request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:'),
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });

  return response;
}
