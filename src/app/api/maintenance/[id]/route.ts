import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const log = await prisma.maintenanceLog.findUnique({
    where: { id },
    include: { asset: true },
  });
  if (!log) return NextResponse.json({ error: 'Không tìm thấy log bảo trì' }, { status: 404 });
  return NextResponse.json(log);
}

async function handlePUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const body = await request.json();
    const { issueDescription, serviceProvider, startDate, completedDate, repairCost, status, notes } = body;

    const existing = await prisma.maintenanceLog.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Không tìm thấy log bảo trì' }, { status: 404 });

    const newStatus = status || existing.status;
    let parsedCost: number | null | undefined = undefined;
    if (repairCost !== undefined) {
      parsedCost = repairCost !== '' && repairCost !== null ? parseFloat(repairCost) : null;
    }

    const log = await prisma.maintenanceLog.update({
      where: { id },
      data: {
        issueDescription: issueDescription || undefined,
        serviceProvider: serviceProvider !== undefined ? serviceProvider : undefined,
        startDate: startDate ? new Date(startDate) : undefined,
        completedDate: completedDate !== undefined ? (completedDate ? new Date(completedDate) : null) : undefined,
        repairCost: parsedCost,
        status: newStatus,
        notes: notes !== undefined ? notes : undefined,
      },
      include: { asset: { select: { id: true, assetTag: true, name: true } } },
    });

    // Cập nhật trạng thái của thiết bị phần cứng tương ứng
    if (newStatus === 'RESOLVED' || newStatus === 'CANCELLED') {
      await prisma.hardwareAsset.update({
        where: { id: existing.assetId },
        data: { status: 'AVAILABLE' },
      });
    } else if (newStatus === 'IN_PROGRESS') {
      await prisma.hardwareAsset.update({
        where: { id: existing.assetId },
        data: { status: 'UNDER_MAINTENANCE' },
      });
    }

    return NextResponse.json(log);
  } catch (error) {
    console.error('Error updating maintenance log:', error);
    return NextResponse.json({ error: 'Lỗi cập nhật log bảo trì' }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const existing = await prisma.maintenanceLog.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Không tìm thấy log bảo trì' }, { status: 404 });

    await prisma.maintenanceLog.delete({ where: { id } });

    // Restore asset to AVAILABLE if it was under maintenance
    const stillInMaintenance = await prisma.maintenanceLog.count({
      where: { assetId: existing.assetId, status: 'IN_PROGRESS' },
    });
    if (stillInMaintenance === 0) {
      await prisma.hardwareAsset.update({
        where: { id: existing.assetId },
        data: { status: 'AVAILABLE' },
      });
    }

    return NextResponse.json({ message: 'Đã xóa log bảo trì' });
  } catch (error) {
    console.error('Error deleting maintenance log:', error);
    return NextResponse.json({ error: 'Lỗi xóa log bảo trì' }, { status: 500 });
  }
}

export const PUT = audited(handlePUT);
export const DELETE = audited(handleDELETE);
