import { NextResponse } from 'next/server';
import { getRequestUser } from './current-user';
import { prisma } from './prisma';

export function audited<Args extends [Request, ...unknown[]]>(handle: (...args: Args) => Promise<Response>, adminOnly = false) {
  return async (...args: Args) => {
    const request = args[0];
    const actor = await getRequestUser(request);
    if (!actor) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: 401 });
    if (adminOnly && actor.role !== 'ADMIN') return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 });

    const event = await prisma.auditEvent.create({ data: {
      actorId: actor.id, actorName: actor.username, method: request.method,
      resource: new URL(request.url).pathname, stage: 'ATTEMPT',
    } });
    let response: Response;
    try {
      response = await handle(...args);
    } catch (error) {
      console.error('Audited action failed', error);
      response = NextResponse.json({ error: 'Không thực hiện được thao tác.' }, { status: 500 });
    }
    try {
      await prisma.auditEvent.create({ data: {
        actorId: event.actorId, actorName: event.actorName, method: event.method,
        resource: event.resource, stage: 'RESULT', status: response.status,
      } });
    } catch (error) {
      console.error('Audit result not persisted', event.id, error);
    }
    return response;
  };
}

