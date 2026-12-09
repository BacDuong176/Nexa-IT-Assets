import { prisma } from '@/lib/prisma';

export async function GET() {
  const row = await prisma.branding.findUnique({ where: { id: 1 }, select: { logo: true } });
  if (!row?.logo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.logo), { headers: {
    'Content-Type': 'image/webp',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache',
  } });
}

