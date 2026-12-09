import Link from 'next/link';
import { SquareDot } from 'lucide-react';

interface Kpi {
  label: string;
  value: number | string | undefined;
  detail: string;
  href?: string;
}

export default function KpiCards({ metrics }: { metrics: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(({ label, value, detail, href }) => {
        const contents = <>
          <div className="flex items-start justify-between gap-1">
            <p className="text-xs font-medium text-[var(--nexa-muted)]">{label}</p>
            <span className="hidden rounded-[9px] bg-[var(--nexa-tint)] p-2 text-[var(--nexa-primary)] sm:block" aria-hidden="true">
              <SquareDot size={14} />
            </span>
          </div>
          <p className="my-2 text-[26px] font-semibold leading-tight tabular-nums">
            {typeof value === 'number' ? value.toLocaleString('vi-VN') : (value ?? '—')}
          </p>
          <p className="text-[11px] font-medium text-emerald-700">{detail}</p>
        </>;
        const classes = 'min-w-0 rounded-xl border border-[var(--nexa-border)] bg-white px-3 py-4 sm:px-[18px]';
        return href ? <Link key={label} href={href} className={classes + ' hover:border-blue-300'}>{contents}</Link>
          : <div key={label} className={classes}>{contents}</div>;
      })}
    </div>
  );
}
