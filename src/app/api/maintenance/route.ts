import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') || '';
  const assetId = searchParams.get('assetId') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (assetId) where.assetId = assetId;

  const [logs, total] = await Promise.all([
    prisma.maintenanceLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
            category: true,
            brand: true,
            model: true,
          },
        },
      },
    }),
    prisma.maintenanceLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, limit });
}

async function handlePOST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { assetId, issueDescription, serviceProvider, startDate, completedDate, repairCost, status, notes } = body;

    if (!assetId || !issueDescription || !startDate) {
      return NextResponse.json(
        { error: 'Thiết bị, mô tả sự cố và ngày bắt đầu là bắt buộc' },
        { status: 400 }
      );
    }

    const asset = await prisma.hardwareAsset.findUnique({ where: { id: assetId } });
    if (!asset) {
      return NextResponse.json({ error: 'Thiết bị không tồn tại' }, { status: 404 });
    }

    const maintenanceStatus = status || 'IN_PROGRESS';
    const isCompletedOrCancelled = maintenanceStatus === 'RESOLVED' || maintenanceStatus === 'CANCELLED';
    let parsedCost: number | null = null;
    if (repairCost !== undefined && repairCost !== '' && repairCost !== null) {
      parsedCost = parseFloat(repairCost);
    }

    const [log] = await prisma.$transaction([
      prisma.maintenanceLog.create({
        data: {
          assetId,
          issueDescription,
          serviceProvider: serviceProvider || null,
          startDate: new Date(startDate),
          completedDate: completedDate ? new Date(completedDate) : null,
          repairCost: parsedCost,
          status: maintenanceStatus,
          notes: notes || null,
        },
        include: {
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              brand: true,
              model: true,
            },
          },
        },
      }),
      prisma.hardwareAsset.update({
        where: { id: assetId },
        data: { status: isCompletedOrCancelled ? 'AVAILABLE' : 'UNDER_MAINTENANCE' },
      }),
    ]);

    return NextResponse.json(log, { status: 201 });
  } catch (error) {
    console.error('Error creating maintenance log:', error);
    return NextResponse.json({ error: 'Lỗi tạo log bảo trì' }, { status: 500 });
  }
}

export const POST = audited(handlePOST);
