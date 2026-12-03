import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-medium text-ink-2">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-ink-2">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${accent ? "flame-text" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-ink-2">{children}</p>;
}

export function ComingSoon({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <PageHeader title={title} subtitle="Planned for an upcoming build phase." />
      <Card>
        <ul className="space-y-2 text-sm">
          {items.map((i) => (
            <li key={i} className="flex gap-2">
              <span className="flame-bg mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" />
              {i}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
