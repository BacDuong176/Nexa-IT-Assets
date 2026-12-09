import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { getRequestUser } from '@/lib/current-user';

export async function GET(request: NextRequest) {
  const session = await getRequestUser(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const users = await prisma.user.findMany({
    select: { id: true, username: true, fullName: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ users });
}

async function handlePOST(request: NextRequest) {
  const session = await getRequestUser(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await request.json();
    const { username, fullName, role, password } = body;
    if (role !== undefined && !['ADMIN','TECHNICIAN'].includes(role)) return NextResponse.json({ error: 'Vai trò không hợp lệ.' }, { status: 400 });

    if (!username || !fullName || !password) {
      return NextResponse.json(
        { error: 'Tên đăng nhập, họ tên và mật khẩu là bắt buộc' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json({ error: 'Tên đăng nhập đã tồn tại' }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        username,
        fullName,
        role: role || 'TECHNICIAN',
        passwordHash,
      },
      select: { id: true, username: true, fullName: true, role: true, createdAt: true },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Lỗi tạo người dùng' }, { status: 500 });
  }
}

export const POST = audited(handlePOST, true);
