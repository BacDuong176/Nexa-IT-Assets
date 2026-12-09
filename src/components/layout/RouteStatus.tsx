import Link from 'next/link';

export default function RouteStatus({ title, message }: { title: string; message: string }) {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-gray-600">{message}</p>
      <Link className="font-medium text-blue-700 hover:underline" href="/dashboard">Về Tổng quan</Link>
    </section>
  );
}
