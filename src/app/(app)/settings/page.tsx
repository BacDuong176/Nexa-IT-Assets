import Link from 'next/link';

export default function SettingsPage() {
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Cài đặt</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link className="rounded-xl border bg-white p-5 font-medium hover:border-blue-600" href="/settings/users">
          Tài khoản
        </Link>
        <Link className="rounded-xl border bg-white p-5 font-medium hover:border-blue-600" href="/settings/branding">Nhận diện thương hiệu</Link>
        <Link className="rounded-xl border bg-white p-5 font-medium hover:border-blue-600" href="/settings/audit">Nhật ký hoạt động</Link>
        <Link className="rounded-xl border bg-white p-5 font-medium hover:border-blue-600" href="/settings/database">
          Quản lý cơ sở dữ liệu
        </Link>
      </div>
    </section>
  );
}
