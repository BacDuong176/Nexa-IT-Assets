import { audited } from '@/lib/audit';
import { publicLicense } from '@/lib/license-public';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Tự động cập nhật các license đã quá hạn sang trạng thái EXPIRED
  const now = new Date();
  await prisma.softwareLicense.updateMany({
    where: {
      status: 'ACTIVE',
      expirationDate: {
        lt: now,
      },
    },
    data: {
      status: 'EXPIRED',
    },
  });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const skip = (page - 1) * limit;

  const renewalDeadline = new Date(now);
  renewalDeadline.setDate(renewalDeadline.getDate() + 30);
  const where = {
    ...(search && {
      OR: [{ softwareName: { contains: search } }, { vendor: { contains: search } }],
    }),
    ...(searchParams.get('renewals') === '1' && {
      status: 'ACTIVE',
      expirationDate: { gte: now, lte: renewalDeadline },
    }),
  };

  const [licenses, total] = await Promise.all([
    prisma.softwareLicense.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.softwareLicense.count({ where }),
  ]);

  return NextResponse.json({ licenses: licenses.map(publicLicense), total, page, limit });
}

async function handlePOST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { softwareName, licenseKey, vendor, seatsTotal, purchaseDate, expirationDate, notes } = body;

    if (!softwareName || !licenseKey) {
      return NextResponse.json({ error: 'Tên phần mềm và license key là bắt buộc' }, { status: 400 });
    }

    // Auto-determine status based on expiration date
    let status = 'ACTIVE';
    if (expirationDate) {
      const exp = new Date(expirationDate);
      exp.setHours(23, 59, 59, 999);
      if (exp < new Date()) {
        status = 'EXPIRED';
      }
    }

    const license = await prisma.softwareLicense.create({
      data: {
        softwareName,
        licenseKey,
        vendor: vendor || null,
        seatsTotal: seatsTotal ? parseInt(seatsTotal, 10) : 1,
        seatsUsed: 0,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        expirationDate: expirationDate ? new Date(expirationDate) : null,
        status,
        notes: notes || null,
      },
    });

    return NextResponse.json(publicLicense(license), { status: 201 });
  } catch (error) {
    console.error('Error creating license:', error);
    return NextResponse.json({ error: 'Lỗi tạo license' }, { status: 500 });
  }
}

export const POST = audited(handlePOST);
