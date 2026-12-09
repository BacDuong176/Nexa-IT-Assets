import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/current-user';
import { databasePath } from '../../../../../ops/database.cjs';
import { prisma } from '@/lib/prisma';
import { stat } from 'node:fs/promises';

export async function GET(request: NextRequest) {
  const session = await getRequestUser(request);
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Chỉ tài khoản quản trị viên mới có quyền xem thông tin cơ sở dữ liệu.' },
      { status: 403 }
    );
  }

  try {
    const filename = databasePath();
    const file = await stat(filename);
    const [users, hardwareAssets, employees, licenses, assignments, maintenanceLogs] = await Promise.all([
      prisma.user.count(), prisma.hardwareAsset.count(), prisma.employee.count(), prisma.softwareLicense.count(), prisma.assetAssignment.count(), prisma.maintenanceLog.count(),
    ]);
    const info = { databasePath: filename, exists: true, sizeBytes: file.size, lastModified: file.mtime, stats: { users, hardwareAssets, employees, licenses, assignments, maintenanceLogs } };
    return NextResponse.json(info);
  } catch (error) {
    console.error('Database info error:', error);
    return NextResponse.json(
      { error: 'Không thể lấy thông tin cơ sở dữ liệu: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}

