import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    let asset = await prisma.hardwareAsset.findUnique({
      where: { id: (await params).id },
      include: {
        assignments: {
          orderBy: { handoverDate: 'desc' },
          include: {
            employee: {
              select: {
                fullName: true,
                employeeCode: true,
                department: true,
                position: true,
              },
            },
            handoverBy: {
              select: { fullName: true },
            },
          },
        },
        maintenanceLogs: {
          orderBy: { startDate: 'desc' },
        },
        licenseAssignments: {
          where: { isActive: true },
          include: {
            license: {
              select: { softwareName: true, vendor: true, expirationDate: true },
            },
          },
        },
      },
    });

    if (!asset) {
      asset = await prisma.hardwareAsset.findUnique({
        where: { assetTag: (await params).id },
        include: {
          assignments: {
            orderBy: { handoverDate: 'desc' },
            include: {
              employee: {
                select: {
                  fullName: true,
                  employeeCode: true,
                  department: true,
                  position: true,
                },
              },
              handoverBy: {
                select: { fullName: true },
              },
            },
          },
          maintenanceLogs: {
            orderBy: { startDate: 'desc' },
          },
          licenseAssignments: {
            where: { isActive: true },
            include: {
              license: {
                select: { softwareName: true, vendor: true, expirationDate: true },
              },
            },
          },
        },
      });
    }

    if (!asset) {
      return NextResponse.json(
        { error: 'Không tìm thấy tài sản' },
        { status: 404 }
      );
    }

    return NextResponse.json(asset);
  } catch (error) {
    console.error('Get asset error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tải thông tin tài sản' },
      { status: 500 }
    );
  }
}

async function handlePUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const {
      assetTag,
      name,
      category,
      brand,
      model,
      serialNumber,
      specifications,
      purchaseDate,
      warrantyExpiry,
      status,
      notes,
    } = body;

    // Validate required fields
    if (!assetTag || !assetTag.trim()) {
      return NextResponse.json(
        { error: 'Mã tài sản là bắt buộc' },
        { status: 400 }
      );
    }
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Tên thiết bị là bắt buộc' },
        { status: 400 }
      );
    }
    if (!category || !category.trim()) {
      return NextResponse.json(
        { error: 'Danh mục là bắt buộc' },
        { status: 400 }
      );
    }

    // Check assetTag unique (excluding current)
    const existing = await prisma.hardwareAsset.findFirst({
      where: {
        assetTag: assetTag.trim(),
        NOT: { id: (await params).id },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Mã tài sản đã tồn tại' },
        { status: 409 }
      );
    }

    const asset = await prisma.hardwareAsset.update({
      where: { id: (await params).id },
      data: {
        assetTag: assetTag.trim(),
        name: name.trim(),
        category: category.trim(),
        brand: brand?.trim() || null,
        model: model?.trim() || null,
        serialNumber: serialNumber?.trim() || null,
        specifications: specifications?.trim() || null,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        warrantyExpiry: warrantyExpiry ? new Date(warrantyExpiry) : null,
        status: status || 'AVAILABLE',
        notes: notes?.trim() || null,
      },
    });

    return NextResponse.json(asset);
  } catch (error) {
    console.error('Update asset error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi cập nhật tài sản' },
      { status: 500 }
    );
  }
}

async function handleDELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const asset = await prisma.hardwareAsset.findUnique({
      where: { id: (await params).id },
      include: {
        assignments: { where: { status: 'ACTIVE' } },
      },
    });

    if (!asset) {
      return NextResponse.json(
        { error: 'Không tìm thấy tài sản' },
        { status: 404 }
      );
    }

    if (asset.status !== 'AVAILABLE') {
      return NextResponse.json(
        {
          error:
            'Chỉ có thể xóa tài sản ở trạng thái Sẵn có. Vui lòng thay đổi trạng thái trước.',
        },
        { status: 400 }
      );
    }

    if (asset.assignments.length > 0) {
      return NextResponse.json(
        {
          error:
            'Không thể xóa tài sản đang được bàn giao. Vui lòng thu hồi trước.',
        },
        { status: 400 }
      );
    }

    const hasHistory = await prisma.assetAssignment.count({ where: { assetId: (await params).id } });
    const hasMaintenance = await prisma.maintenanceLog.count({ where: { assetId: (await params).id } });
    if (hasHistory > 0 || hasMaintenance > 0) {
      return NextResponse.json(
        {
          error:
            'Không thể xóa tài sản đã có lịch sử bàn giao hoặc bảo trì. Vui lòng chuyển trạng thái sang "Đã thanh lý" (LIQUIDATED).',
        },
        { status: 400 }
      );
    }

    await prisma.hardwareAsset.delete({ where: { id: (await params).id } });

    return NextResponse.json({ message: 'Xóa tài sản thành công' });
  } catch (error) {
    console.error('Delete asset error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi xóa tài sản' },
      { status: 500 }
    );
  }
}

export const PUT = audited(handlePUT);
export const DELETE = audited(handleDELETE);
