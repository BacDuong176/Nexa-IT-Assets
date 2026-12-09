'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface Snapshot { id: string; bytes: number; at: string }

export default function DatabasePage() {
  const [items, setItems] = useState<Snapshot[]>([]);
  const [pending, setPending] = useState(false);
  const [backupFailure, setBackupFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [backups, restore] = await Promise.all([
      fetch('/api/database/backup', { cache: 'no-store' }),
      fetch('/api/database/restore', { cache: 'no-store' }),
    ]);
    if (!backups.ok || !restore.ok) throw new Error('Không thể đọc trạng thái sao lưu.');
    const data = await backups.json();
    setItems(data.snapshots);
    setBackupFailure(data.failure?.failedAt ?? null);
    setPending((await restore.json()).pending);
  }

  useEffect(() => { load().catch(error => setError(error.message)); }, []);

  async function createSnapshot() {
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/database/backup', { method: 'POST' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Sao lưu thất bại.');
      await load();
      setMessage('Đã tạo bản sao. Bạn có thể tải tệp về để lưu ở máy khác.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  async function stage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('database');
    if (!(file instanceof File) || !file.size || file.size > 128 * 1024 * 1024) {
      setError('Chọn một tệp .db có dung lượng từ 1 byte đến 128 MB.');
      return;
    }
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/database/restore', {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file,
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Không thể chuẩn bị khôi phục.');
      setPending(true);
      setMessage('Bản sao đã được xác minh và chờ quản trị viên máy chủ khôi phục.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  async function cancelRestore() {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/database/restore', { method: 'DELETE' });
      if (!response.ok) throw new Error('Không thể hủy bản đã chuẩn bị.');
      setPending(false);
      setMessage('Đã hủy bản khôi phục đang chờ.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <h1 className="text-2xl font-bold">Quản lý cơ sở dữ liệu</h1>
    {message && <p role="status" className="text-emerald-800">{message}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <section className="nexa-panel space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Bản sao lưu</h2>
          <p className="text-sm text-gray-600">Dịch vụ Windows tạo bản sao tự động mỗi ngày và giữ 14 bản tự động. Tải bản sao về nơi lưu độc lập với máy chủ.</p>
        </div>
        <button disabled={busy} className="nexa-primary-button disabled:opacity-50" onClick={createSnapshot}>Tạo bản sao ngay</button>
      </div>
      {backupFailure && <p role="alert" className="text-red-700">Lần sao lưu tự động thất bại lúc {new Date(backupFailure).toLocaleString("vi-VN")}. Kiểm tra ổ đĩa và nhật ký dịch vụ.</p>}
      {items.length ? <div className="overflow-x-auto"><table className="nexa-table w-full text-left text-sm">
        <thead><tr><th className="p-2">Bản sao</th><th className="p-2">Thời điểm</th><th className="p-2">Dung lượng</th><th className="p-2">Tệp</th></tr></thead>
        <tbody>{items.map(item => <tr key={item.id}>
          <td className="p-2">{item.id}</td><td className="p-2">{new Date(item.at).toLocaleString('vi-VN')}</td>
          <td className="p-2">{Math.ceil(item.bytes / 1024).toLocaleString('vi-VN')} KB</td>
          <td className="p-2"><a className="font-medium text-blue-700 underline" href={'/api/database/backup?id=' + encodeURIComponent(item.id)}>Tải xuống</a></td>
        </tr>)}</tbody>
      </table></div> : <p>Chưa có bản sao lưu.</p>}
    </section>
    <section className="nexa-panel space-y-3 p-4">
      <h2 className="font-semibold">Chuẩn bị khôi phục</h2>
      <p className="text-sm text-gray-600">Trang này chỉ xác minh và chuẩn bị tệp. Quản trị viên máy chủ chạy Restore-Nexa.ps1 để dừng dịch vụ, áp dụng bản sao và mở lại hệ thống.</p>
      {pending ? <div className="flex flex-wrap items-center gap-3"><p role="status" className="font-medium text-amber-800">Có bản sao đang chờ khôi phục.</p><button disabled={busy} className="rounded border px-3 py-2" onClick={cancelRestore}>Hủy bản chờ khôi phục</button></div> :
        <form onSubmit={stage} className="flex flex-wrap items-center gap-2">
          <label htmlFor="database">Bản sao SQLite</label>
          <input required id="database" type="file" name="database" accept=".db" className="max-w-full"/>
          <button disabled={busy} className="nexa-primary-button disabled:opacity-50">Xác minh bản sao</button>
        </form>}
    </section>
  </div>;
}

