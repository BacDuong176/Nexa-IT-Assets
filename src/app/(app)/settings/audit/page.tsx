import { prisma } from '@/lib/prisma';

export default async function AuditPage() {
  const events = await prisma.auditEvent.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 100 });
  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Nhật ký hoạt động</h1>
    <p className="text-sm text-gray-600">Hiển thị tối đa 100 sự kiện gần nhất.</p>
    <div className="nexa-panel overflow-x-auto"><table className="nexa-table w-full text-sm">
      <thead><tr><th className="p-2">Thời điểm</th><th className="p-2">Tài khoản</th><th className="p-2">Thao tác</th><th className="p-2">Kết quả</th></tr></thead>
      <tbody>{events.map(event => <tr key={event.id}>
        <td className="p-2">{event.createdAt.toLocaleString('vi-VN')}</td><td className="p-2">{event.actorName}</td>
        <td className="p-2">{event.method} {event.resource}</td><td className="p-2">{event.status ?? 'Đã nhận yêu cầu'}</td>
      </tr>)}</tbody>
    </table>{!events.length && <p className="p-4">Chưa có nhật ký.</p>}</div>
  </section>;
}

