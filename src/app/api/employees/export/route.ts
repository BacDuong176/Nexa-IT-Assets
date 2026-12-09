import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const department = searchParams.get('department') || '';
    const status = searchParams.get('status') || '';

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

    const employees = await prisma.employee.findMany({
      where,
      orderBy: { employeeCode: 'asc' },
      include: {
        _count: {
          select: {
            assetAssignments: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    const STATUS_MAP: Record<string, string> = {
      ACTIVE: 'Đang làm việc',
      INACTIVE: 'Đã nghỉ việc',
      ON_LEAVE: 'Đang nghỉ phép',
    };

    const rows = employees.map((emp) => ({
      'Mã nhân viên': emp.employeeCode,
      'Họ và tên': emp.fullName,
      'Email': emp.email,
      'Phòng ban': emp.department,
      'Chức vụ': emp.position,
      'Trạng thái': STATUS_MAP[emp.status] || emp.status,
      'Số thiết bị đang giữ': emp._count.assetAssignments,
      'Ngày tạo': emp.createdAt ? new Date(emp.createdAt).toLocaleDateString('vi-VN') : '',
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    const colWidths = [
      { wch: 16 }, // Mã nhân viên
      { wch: 28 }, // Họ và tên
      { wch: 32 }, // Email
      { wch: 24 }, // Phòng ban
      { wch: 24 }, // Chức vụ
      { wch: 18 }, // Trạng thái
      { wch: 22 }, // Số thiết bị đang giữ
      { wch: 16 }, // Ngày tạo
    ];
    worksheet['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Nhân viên');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = `danh-sach-nhan-vien-${new Date().toISOString().slice(0, 10)}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Export employees error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi xuất danh sách nhân viên ra Excel' },
      { status: 500 }
    );
  }
}

