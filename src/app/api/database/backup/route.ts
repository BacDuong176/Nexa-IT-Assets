import { audited } from '@/lib/audit';
import { readFileSync, createReadStream } from 'node:fs';
import path from 'node:path';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/current-user';
import { databasePath, listSnapshots, snapshot, snapshotPath } from '../../../../../ops/database.cjs';

async function handleGET(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) {
    let failure: { failedAt: string } | null = null;
    try { failure = JSON.parse(readFileSync(path.join(path.dirname(databasePath()), 'backup-status.json'), 'utf8')); }
    catch { /* no recorded failure */ }
    return NextResponse.json({ snapshots: listSnapshots(), failure }, { headers: { 'Cache-Control': 'no-store' } });
  }
  try {
    const filename = snapshotPath(id);
    const entry = await stat(filename);
    const stream = Readable.toWeb(createReadStream(filename));
    return new Response(stream as ReadableStream, { headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(entry.size),
      'Content-Disposition': 'attachment; filename="' + id + '"',
      'Cache-Control': 'no-store',
    } });
  } catch { return new Response(null, { status: 404 }); }
}

async function handlePOST(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  try {
    return NextResponse.json({ id: await snapshot() }, { status: 201 });
  } catch (error) {
    console.error('Database backup failed', error);
    return NextResponse.json({ error: 'Không tạo được bản sao. Kiểm tra quyền ghi và dung lượng thư mục sao lưu.' }, { status: 500 });
  }
}

export const POST = audited(handlePOST, true);
export const GET = audited(handleGET, true);
