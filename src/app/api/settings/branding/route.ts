import { audited } from '@/lib/audit';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/current-user';
import { defaults, readablePrimary } from '@/lib/branding-defaults';
import { prisma } from '@/lib/prisma';

async function handlePUT(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  if (Number(request.headers.get('content-length')) > 2_200_000) return new Response(null, { status: 413 });
  try {
    const input = await request.formData();
    const name = String(input.get('name') ?? '').trim().replace(/\s+/g, ' ');
    const color = String(input.get('color') ?? '').toLowerCase();
    if (!name || name.length > 80 || !readablePrimary(color)) {
      return NextResponse.json({ error: 'Tên phải dài từ 1 đến 80 ký tự và màu phải dễ đọc với chữ trắng.' }, { status: 400 });
    }
    const file = input.get('logo');
    let logo: Buffer | null | undefined;
    if (file instanceof File && file.size) {
      if (file.size > 2 * 1024 * 1024) return new Response(null, { status: 413 });
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_000_000 });
      const info = await image.metadata();
      if (!['png','jpeg','webp'].includes(info.format ?? '')) {
        return NextResponse.json({ error: 'Logo phải là PNG, JPEG hoặc WebP.' }, { status: 400 });
      }
      logo = await image.rotate().resize(512, 256, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
    } else if (input.get('removeLogo') === '1') logo = null;
    await prisma.branding.upsert({ where: { id: 1 }, update: { name, color, logo }, create: { id: 1, name, color, logo } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Không lưu được nhận diện. Kiểm tra định dạng ảnh và dữ liệu đã nhập.' }, { status: 400 });
  }
}

async function handleDELETE(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  const { name, color } = defaults;
  await prisma.branding.upsert({ where: { id: 1 }, create: { id: 1, name, color }, update: { name, color, logo: null } });
  return NextResponse.json({ ok: true });
}

export const PUT = audited(handlePUT, true);
export const DELETE = audited(handleDELETE, true);
