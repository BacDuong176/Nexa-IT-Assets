import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { getRequestUser } from '@/lib/current-user';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getRequestUser(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, fullName: true, role: true, createdAt: true },
  });
  if (!user) return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
  return NextResponse.json(user);
}

async function handlePUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getRequestUser(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  try {
    const body = await request.json();
    const { fullName, role, newPassword } = body;
    if (role !== undefined && !['ADMIN','TECHNICIAN'].includes(role)) return NextResponse.json({ error: 'Vai trò không hợp lệ.' }, { status: 400 });

    const updateData: Record<string, unknown> = {};
    if (fullName) updateData.fullName = fullName;
    if (id === session.id && role && role !== 'ADMIN') return NextResponse.json({ error: 'Không thể tự thu hồi quyền quản trị.' }, { status: 409 });
    if (role) updateData.role = role;
    if (newPassword) updateData.passwordHash = await hashPassword(newPassword);

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, fullName: true, role: true, createdAt: true },
    });

    return NextResponse.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Lỗi cập nhật người dùng' }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getRequestUser(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  if (session.id === id) {
    return NextResponse.json({ error: 'Không thể xóa tài khoản của chính mình' }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: 'Đã xóa người dùng' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Lỗi xóa người dùng' }, { status: 500 });
  }
}

export const PUT = audited(handlePUT, true);
export const DELETE = audited(handleDELETE, true);
