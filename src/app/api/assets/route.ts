import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const status = searchParams.get('status') || '';

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { assetTag: { contains: search } },
        { serialNumber: { contains: search } },
        { name: { contains: search } },
        { brand: { contains: search } },
        { model: { contains: search } },
      ];
    }

    if (category) {
      where.category = category;
    }

    if (status) {
      where.status = status;
    }

    const [assets, total] = await Promise.all([
      prisma.hardwareAsset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignments: {
            where: { status: 'ACTIVE' },
            include: {
              employee: {
                select: { fullName: true, department: true },
              },
            },
            orderBy: { handoverDate: 'desc' },
            take: 1,
          },
        },
      }),
      prisma.hardwareAsset.count({ where }),
    ]);

    return NextResponse.json({
      assets,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Assets list error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tải danh sách tài sản' },
      { status: 500 }
    );
  }
}

async function handlePOST(request: NextRequest) {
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

    // Check unique assetTag
    const existing = await prisma.hardwareAsset.findUnique({
      where: { assetTag: assetTag.trim() },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Mã tài sản đã tồn tại' },
        { status: 409 }
      );
    }

    const asset = await prisma.hardwareAsset.create({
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

    return NextResponse.json(asset, { status: 201 });
  } catch (error) {
    console.error('Create asset error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tạo tài sản mới' },
      { status: 500 }
    );
  }
}

export const POST = audited(handlePOST);
