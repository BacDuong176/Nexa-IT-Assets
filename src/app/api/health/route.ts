import { prisma } from '@/lib/prisma';
import manifest from '../../../../package.json';

const identity = { service: 'NexaPilot', version: manifest.version };

export async function GET() {
  try {
    await Promise.all([prisma.user.count(), prisma.branding.count(), prisma.auditEvent.count()]);
    return Response.json({ ...identity, status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ ...identity, status: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

