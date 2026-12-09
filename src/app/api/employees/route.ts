import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const department = searchParams.get('department') || '';
  const status = searchParams.get('status') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (department) where.department = department;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { fullName: { contains: search } },
      { employeeCode: { contains: search } },
      { email: { contains: search } },
    ];
  }

  const [employees, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            assetAssignments: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    }),
    prisma.employee.count({ where }),
  ]);

  // Map to include assetCount
  const result = employees.map((e) => ({
    ...e,
    assetCount: e._count.assetAssignments,
    _count: undefined,
  }));

  return NextResponse.json({ employees: result, total, page, limit });
}

async function handlePOST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { employeeCode, fullName, email, department, position, status } = body;

    if (!employeeCode || !fullName || !email || !department || !position) {
      return NextResponse.json(
        { error: 'Mã nhân viên, họ tên, email, phòng ban và chức vụ là bắt buộc' },
        { status: 400 }
      );
    }

    // Check unique constraints
    const existing = await prisma.employee.findFirst({
      where: { OR: [{ employeeCode }, { email }] },
    });
    if (existing) {
      if (existing.employeeCode === employeeCode) {
        return NextResponse.json({ error: 'Mã nhân viên đã tồn tại' }, { status: 400 });
      }
      return NextResponse.json({ error: 'Email đã tồn tại' }, { status: 400 });
    }

    const employee = await prisma.employee.create({
      data: {
        employeeCode,
        fullName,
        email,
        department,
        position,
        status: status || 'ACTIVE',
      },
    });

    return NextResponse.json(employee, { status: 201 });
  } catch (error) {
    console.error('Error creating employee:', error);
    return NextResponse.json({ error: 'Lỗi tạo nhân viên' }, { status: 500 });
  }
}

export const POST = audited(handlePOST);
