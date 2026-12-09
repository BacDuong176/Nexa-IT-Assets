import { cache } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { defaults } from './branding-defaults';

export const getBranding = cache(async () => {
  await connection();
  const row = await prisma.branding.findUnique({ where: { id: 1 } });
  return row ? { name: row.name, color: row.color, logoUrl: row.logo ? '/api/branding/logo?v=' + row.updatedAt.getTime() : null } : defaults;
});

