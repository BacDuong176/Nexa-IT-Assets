import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || '';
    const status = searchParams.get('status') || '';

    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    if (status) where.status = status;

    const assets = await prisma.hardwareAsset.findMany({
      where,
      orderBy: { assetTag: 'asc' },
      include: {
        assignments: {
          where: { status: 'ACTIVE' },
          include: {
            employee: { select: { fullName: true, department: true } },
          },
          take: 1,
          orderBy: { handoverDate: 'desc' },
        },
      },
    });

    const STATUS_MAP: Record<string, string> = {
      AVAILABLE: 'Sẵn có',
      IN_USE: 'Đang sử dụng',
      UNDER_MAINTENANCE: 'Đang bảo trì',
      BROKEN: 'Hỏng',
      LIQUIDATED: 'Đã thanh lý',
    };

    const rows = assets.map((asset) => ({
      'Mã TS': asset.assetTag,
      'Tên thiết bị': asset.name,
      'Danh mục': asset.category,
      'Thương hiệu': asset.brand || '',
      Model: asset.model || '',
      'Số Serial': asset.serialNumber || '',
      'Thông số kỹ thuật': asset.specifications || '',
      'Ngày mua': asset.purchaseDate
        ? new Date(asset.purchaseDate).toLocaleDateString('vi-VN')
        : '',
      'Hết bảo hành': asset.warrantyExpiry
        ? new Date(asset.warrantyExpiry).toLocaleDateString('vi-VN')
        : '',
      'Trạng thái': STATUS_MAP[asset.status] || asset.status,
      'Người sử dụng':
        asset.assignments[0]?.employee?.fullName || '',
      'Phòng ban':
        asset.assignments[0]?.employee?.department || '',
      'Ghi chú': asset.notes || '',
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    const colWidths = [
      { wch: 14 },
      { wch: 30 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 20 },
      { wch: 40 },
      { wch: 14 },
      { wch: 14 },
      { wch: 20 },
      { wch: 24 },
      { wch: 20 },
      { wch: 30 },
    ];
    worksheet['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Tài sản');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    const filename = `tai-san-${new Date().toISOString().slice(0, 10)}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Export assets error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi xuất file Excel' },
      { status: 500 }
    );
  }
}
