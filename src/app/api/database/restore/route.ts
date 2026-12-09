import { audited } from '@/lib/audit';
import { existsSync, rmSync } from 'node:fs';
import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/current-user';
import { MAX_UPLOAD, pendingPath, stageRestore } from '../../../../../ops/database.cjs';

export async function GET(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  return NextResponse.json({ pending: existsSync(pendingPath()) }, { headers: { 'Cache-Control': 'no-store' } });
}

async function handlePOST(request: Request) {
  if ((await getRequestUser(request))?.role !== 'ADMIN') return new Response(null, { status: 403 });
  if (request.headers.get('content-type') !== 'application/octet-stream') return new Response(null, { status: 415 });
  const declared = Number(request.headers.get('content-length'));
  if (declared > MAX_UPLOAD) return new Response(null, { status: 413 });
  if (!request.body) return new Response(null, { status: 400 });
  const pieces: Uint8Array[] = [];
  const reader = request.body.getReader();
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_UPLOAD) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      pieces.push(value);
    }
    stageRestore(Buffer.concat(pieces, size));
    return NextResponse.json({ pending: true }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Không thể xác minh bản sao.';
    return NextResponse.json({ error: message }, { status: 400 });
  } finally { reader.releaseLock(); }
}

export const POST = audited(handlePOST, true);

export const DELETE = audited(async (_request: Request) => {
  rmSync(pendingPath(), { force: true });
  return NextResponse.json({ pending: false });
}, true);
