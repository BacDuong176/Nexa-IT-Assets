import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const assignments = await prisma.licenseAssignment.findMany({
    where: { licenseId: id },
    include: {
      employee: { select: { id: true, employeeCode: true, fullName: true, department: true } },
      hardwareAsset: { select: { id: true, assetTag: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ assignments });
}

async function handlePOST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  try {
    const body = await request.json();
    const { employeeId, hardwareAssetId, notes } = body;

    const license = await prisma.softwareLicense.findUnique({ where: { id } });
    if (!license) return NextResponse.json({ error: 'Không tìm thấy license' }, { status: 404 });

    if (license.status === 'EXPIRED' || (license.expirationDate && new Date(license.expirationDate) < new Date())) {
      return NextResponse.json({ error: 'Không thể cấp phát bản quyền đã hết hạn' }, { status: 400 });
    }

    if (license.seatsUsed >= license.seatsTotal) {
      return NextResponse.json({ error: 'Đã hết số lượng license' }, { status: 400 });
    }

    const [assignment] = await prisma.$transaction([
      prisma.licenseAssignment.create({
        data: {
          licenseId: id,
          employeeId: employeeId || null,
          hardwareAssetId: hardwareAssetId || null,
          notes: notes || null,
          isActive: true,
        },
        include: {
          employee: { select: { id: true, employeeCode: true, fullName: true, department: true } },
          hardwareAsset: { select: { id: true, assetTag: true, name: true } },
        },
      }),
      prisma.softwareLicense.update({
        where: { id },
        data: { seatsUsed: { increment: 1 } },
      }),
    ]);

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error('Error creating license assignment:', error);
    return NextResponse.json({ error: 'Lỗi tạo license assignment' }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const assignmentId = searchParams.get('assignmentId');

  if (!assignmentId) {
    return NextResponse.json({ error: 'assignmentId là bắt buộc' }, { status: 400 });
  }

  try {
    const assignment = await prisma.licenseAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.licenseId !== id) {
      return NextResponse.json({ error: 'Không tìm thấy phân bổ license' }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.licenseAssignment.delete({ where: { id: assignmentId } }),
      prisma.softwareLicense.update({
        where: { id },
        data: { seatsUsed: { decrement: 1 } },
      }),
    ]);

    return NextResponse.json({ message: 'Đã thu hồi license thành công' });
  } catch (error) {
    console.error('Error deleting license assignment:', error);
    return NextResponse.json({ error: 'Lỗi khi thu hồi license' }, { status: 500 });
  }
}

export const POST = audited(handlePOST);
export const DELETE = audited(handleDELETE);
