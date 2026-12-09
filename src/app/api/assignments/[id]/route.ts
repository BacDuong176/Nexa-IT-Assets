import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const assignment = await prisma.assetAssignment.findUnique({
    where: { id },
    include: {
      asset: true,
      employee: true,
      handoverBy: { select: { id: true, fullName: true, username: true } },
    },
  });
  if (!assignment) return NextResponse.json({ error: 'Không tìm thấy phiếu bàn giao' }, { status: 404 });
  return NextResponse.json(assignment);
}

async function handlePUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const body = await request.json();
    const { returnDate, returnNotes, status } = body;

    const existing = await prisma.assetAssignment.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Không tìm thấy phiếu bàn giao' }, { status: 404 });

    const updatedAssignment = await prisma.assetAssignment.update({
      where: { id },
      data: {
        returnDate: returnDate ? new Date(returnDate) : undefined,
        returnNotes: returnNotes !== undefined ? returnNotes : undefined,
        status: status || undefined,
      },
      include: {
        asset: true,
        employee: true,
        handoverBy: { select: { id: true, fullName: true, username: true } },
      },
    });

    // If returning asset, update asset status back to AVAILABLE
    if (status === 'RETURNED') {
      await prisma.hardwareAsset.update({
        where: { id: existing.assetId },
        data: { status: 'AVAILABLE' },
      });
    }

    return NextResponse.json(updatedAssignment);
  } catch (error) {
    console.error('Error updating assignment:', error);
    return NextResponse.json({ error: 'Lỗi cập nhật phiếu bàn giao' }, { status: 500 });
  }
}

async function handleDELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const existing = await prisma.assetAssignment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy phiếu bàn giao' }, { status: 404 });
    }

    // Nếu phiếu đang ở trạng thái ACTIVE mà bị xóa, hoàn trả trạng thái tài sản về AVAILABLE
    if (existing.status === 'ACTIVE') {
      await prisma.hardwareAsset.update({
        where: { id: existing.assetId },
        data: { status: 'AVAILABLE' },
      });
    }

    await prisma.assetAssignment.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Đã xóa phiếu bàn giao thành công' });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa phiếu bàn giao' }, { status: 500 });
  }
}

export const PUT = audited(handlePUT);
export const DELETE = audited(handleDELETE);
