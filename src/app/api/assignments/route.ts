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
  const employeeId = searchParams.get('employeeId') || '';
  const dateFrom = searchParams.get('dateFrom') || '';
  const dateTo = searchParams.get('dateTo') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (assetId) where.assetId = assetId;
  if (employeeId) where.employeeId = employeeId;
  if (dateFrom || dateTo) {
    where.handoverDate = {};
    if (dateFrom) (where.handoverDate as Record<string, unknown>).gte = new Date(dateFrom);
    if (dateTo) (where.handoverDate as Record<string, unknown>).lte = new Date(dateTo);
  }

  const [assignments, total] = await Promise.all([
    prisma.assetAssignment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { handoverDate: 'desc' },
      include: {
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
            category: true,
            brand: true,
            model: true,
            serialNumber: true,
            specifications: true,
          },
        },
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: true,
            position: true,
            email: true,
          },
        },
        handoverBy: {
          select: { id: true, fullName: true, username: true },
        },
      },
    }),
    prisma.assetAssignment.count({ where }),
  ]);

  return NextResponse.json({ assignments, total, page, limit });
}

async function handlePOST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { assetId, employeeId, handoverDate, handoverNotes, conditionNotes } = body;

    if (!assetId || !employeeId || !handoverDate) {
      return NextResponse.json(
        { error: 'Thiết bị, nhân viên và ngày bàn giao là bắt buộc' },
        { status: 400 }
      );
    }

    // Validate asset is available
    const asset = await prisma.hardwareAsset.findUnique({ where: { id: assetId } });
    if (!asset) {
      return NextResponse.json({ error: 'Thiết bị không tồn tại' }, { status: 404 });
    }
    if (asset.status !== 'AVAILABLE') {
      return NextResponse.json(
        { error: 'Thiết bị không trong trạng thái sẵn sàng để cấp phát' },
        { status: 400 }
      );
    }

    // Validate employee exists
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) {
      return NextResponse.json({ error: 'Nhân viên không tồn tại' }, { status: 404 });
    }

    // Create assignment and update asset status atomically
    const [assignment] = await prisma.$transaction([
      prisma.assetAssignment.create({
        data: {
          assetId,
          employeeId,
          type: 'CHECK_OUT',
          handoverDate: new Date(handoverDate),
          handoverByUserId: session.id,
          handoverNotes: handoverNotes || null,
          returnNotes: conditionNotes || null,
          status: 'ACTIVE',
        },
        include: {
          asset: true,
          employee: true,
          handoverBy: { select: { id: true, fullName: true, username: true } },
        },
      }),
      prisma.hardwareAsset.update({
        where: { id: assetId },
        data: { status: 'IN_USE' },
      }),
    ]);

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error('Error creating assignment:', error);
    return NextResponse.json({ error: 'Lỗi tạo phiếu bàn giao' }, { status: 500 });
  }
}

export const POST = audited(handlePOST);
