import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const [
      totalAssets,
      availableAssets,
      inUseAssets,
      underMaintenanceAssets,
      brokenAssets,
      liquidatedAssets,
      licensesExpiringSoon,
      recentAssignments,
      assetsByCategory,
      licenseTotals,
      softwareNames,
    ] = await Promise.all([
      prisma.hardwareAsset.count(),
      prisma.hardwareAsset.count({ where: { status: 'AVAILABLE' } }),
      prisma.hardwareAsset.count({ where: { status: 'IN_USE' } }),
      prisma.hardwareAsset.count({ where: { status: 'UNDER_MAINTENANCE' } }),
      prisma.hardwareAsset.count({ where: { status: 'BROKEN' } }),
      prisma.hardwareAsset.count({ where: { status: 'LIQUIDATED' } }),
      prisma.softwareLicense.findMany({
        where: {
          status: 'ACTIVE',
          expirationDate: {
            gte: now,
            lte: thirtyDaysFromNow,
          },
        },
        orderBy: { expirationDate: 'asc' },
        select: {
          id: true,
          softwareName: true,
          vendor: true,
          expirationDate: true,
          seatsTotal: true,
          seatsUsed: true,
        },
      }),
      prisma.assetAssignment.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          employee: {
            select: { fullName: true, department: true, position: true },
          },
          asset: {
            select: { id: true, name: true, assetTag: true, category: true },
          },
        },
      }),
      prisma.hardwareAsset.groupBy({
        by: ['category'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      prisma.softwareLicense.aggregate({ _sum: { seatsTotal: true, seatsUsed: true } }),
      prisma.softwareLicense.groupBy({ by: ['softwareName'] }),
    ]);

    return NextResponse.json({
      totalAssets,
      availableAssets,
      inUseAssets,
      underMaintenanceAssets,
      brokenAssets,
      liquidatedAssets,
      licenseSeats: licenseTotals._sum.seatsTotal ?? 0,
      usedLicenseSeats: licenseTotals._sum.seatsUsed ?? 0,
      softwareCount: softwareNames.length,
      licensesExpiringSoon,
      recentAssignments,
      assetsByCategory: assetsByCategory.map((item) => ({
        category: item.category,
        count: item._count.id,
      })),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tải dữ liệu dashboard' },
      { status: 500 }
    );
  }
}
