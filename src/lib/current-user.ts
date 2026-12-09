import { getSession, getSessionFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function getCurrentUser() {
  const session = await getSessionFromCookies();
  if (!session) return null;

  return prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, username: true, fullName: true, role: true },
  });
}

export async function getRequestUser(request: Request) {
  const session = await getSession(request);
  if (!session) return null;

  return prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, role: true, username: true },
  });
}