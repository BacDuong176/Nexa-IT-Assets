import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export interface SessionUser {
  id: string;
  username: string;
  fullName: string;
  role: string;
}

const COOKIE_NAME = 'itam-session';

function getSecret(): Uint8Array {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('NEXTAUTH_SECRET is not set');
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createToken(payload: {
  id: string;
  username: string;
  role: string;
  fullName?: string;
}): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getSecret());
}

export async function getSession(request: Request): Promise<SessionUser | null> {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookieMap: Record<string, string> = {};
    cookieHeader.split(';').forEach((part) => {
      const [key, ...rest] = part.trim().split('=');
      if (key) cookieMap[key.trim()] = decodeURIComponent(rest.join('='));
    });

    const token = cookieMap[COOKIE_NAME];
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret());

    return {
      id: payload.id as string,
      username: payload.username as string,
      fullName: (payload.fullName as string) ?? (payload.username as string),
      role: payload.role as string,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret());

    return {
      id: payload.id as string,
      username: payload.username as string,
      fullName: (payload.fullName as string) ?? (payload.username as string),
      role: payload.role as string,
    };
  } catch {
    return null;
  }
}
