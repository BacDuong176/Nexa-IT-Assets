'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { BrandMark, useBranding } from '@/components/layout/BrandingContext';
import { defaults, readablePrimary } from '@/lib/branding-defaults';

export default function BrandingPage() {
  const branding = useBranding();
  const router = useRouter();
  const [name, setName] = useState(branding.name);
  const [color, setColor] = useState(branding.color);
  const [logo, setLogo] = useState(branding.logoUrl);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setLogo(branding.logoUrl); }, [branding.logoUrl]);
  useEffect(() => () => { if (logo?.startsWith('blob:')) URL.revokeObjectURL(logo); }, [logo]);

  async function update(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const form = event?.currentTarget;
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/settings/branding', {
        method: form ? 'PUT' : 'DELETE',
        body: form ? new FormData(form) : undefined,
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Không lưu được nhận diện.');
      if (!form) { setName(defaults.name); setColor(defaults.color); setLogo(null); }
      else form.reset();
      router.refresh();
      setMessage('Đã cập nhật nhận diện.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Nhận diện thương hiệu</h1>
    <form onSubmit={update} className="nexa-panel max-w-xl space-y-4 p-4">
      <label className="block">Tên hiển thị
        <input className="mt-1 block w-full rounded border p-2" value={name} onChange={e => setName(e.target.value)} name="name" maxLength={80} required />
      </label>
      <label className="flex items-center gap-2">Màu chủ đạo
        <input type="color" value={color} onChange={e => setColor(e.target.value)} name="color"/>
        <span>{color}</span>
      </label>
      {!readablePrimary(color) && <p role="alert" className="text-red-700">Chọn màu đậm hơn để chữ trắng dễ đọc.</p>}
      <label className="block">Logo (PNG, JPEG hoặc WebP, tối đa 2 MB)
        <input className="mt-1 block max-w-full" type="file" name="logo" accept="image/png,image/jpeg,image/webp"
          onChange={event => {
            const file = event.target.files?.[0];
            if (file && file.size > 2 * 1024 * 1024) {
              event.target.value = ''; setError('Logo vượt quá 2 MB.'); return;
            }
            setError(''); setLogo(file ? URL.createObjectURL(file) : branding.logoUrl);
          }} />
      </label>
      <label className="flex gap-2"><input type="checkbox" name="removeLogo" value="1" onChange={e => setLogo(e.target.checked ? null : branding.logoUrl)} /> Bỏ logo hiện tại</label>
      <div className="flex items-center gap-2 rounded border p-3" aria-label="Xem trước thương hiệu">
        <BrandMark name={name} color={color} logoUrl={logo} /><strong>{name}</strong>
      </div>
      <div className="flex flex-wrap gap-3">
        <button disabled={busy || !readablePrimary(color)} className="nexa-primary-button disabled:opacity-50">Lưu thay đổi</button>
        <button type="button" disabled={busy} onClick={() => update()} className="rounded border px-3">Khôi phục mặc định</button>
      </div>
      {message && <p role="status">{message}</p>}{error && <p role="alert" className="text-red-700">{error}</p>}
    </form>
  </section>;
}

