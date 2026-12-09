import { prisma } from '@/lib/prisma';
import { audited } from '@/lib/audit';

export const GET = audited(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const license = await prisma.softwareLicense.findUnique({ where: { id: (await params).id }, select: { licenseKey: true } });
  return license ? Response.json(license, { headers: { 'Cache-Control': 'no-store' } }) : new Response(null, { status: 404 });
}, true);

