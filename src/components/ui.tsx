import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold leading-tight tracking-[-0.045em] text-balance">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-[65ch] text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 rounded-2xl border border-line bg-surface p-5 ${className}`}>
      {(title || action) && (
        <div className={`mb-4 flex items-center justify-between gap-3 ${className.includes("p-0") ? "px-5 pt-4" : ""}`}>
          {title && <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** A quiet text link for a card's header, such as "Full report →". */
export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="m-arrow-link shrink-0 rounded-full border border-line px-3 py-1 text-xs font-medium text-ink-2 hover:text-flame-1">
      {children} <span aria-hidden>→</span>
    </Link>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={`relative min-w-0 overflow-hidden rounded-2xl border border-line p-5 shadow-sm ${accent ? "featured-stat" : "bg-surface"}`}>
      <p className={`text-sm font-medium ${accent ? "text-white/90" : "text-ink-2"}`}>{label}</p>
      <p className="mt-4 break-words text-[clamp(1.5rem,2.2vw,2.25rem)] font-semibold leading-tight tracking-[-0.045em] tabular-nums">{value}</p>
      {hint && <p className={`mt-2 text-xs ${accent ? "text-white/85" : "text-ink-2"}`}>{hint}</p>}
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

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const cls =
    variant === "primary"
      ? "flame-bg text-white shadow-sm"
      : "btn border border-line bg-surface text-ink hover:border-ink/25 hover:bg-surface-2";
  return (
    <Link href={href} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ${cls}`}>
      {children}
    </Link>
  );
}

const TONES: Record<string, string> = {
  lead: "bg-surface-2 text-ink-2",
  demo: "bg-[#efe7fb] text-[#6b3fb0]",
  quoted: "bg-[#fdf0dc] text-warn",
  agreed: "bg-[#e3f0fb] text-[#2563a8]",
  in_development: "bg-[#e3f0fb] text-[#2563a8]",
  live: "bg-ok/10 text-ok",
  paused: "bg-surface-2 text-ink-2",
  cancelled: "bg-bad/10 text-bad",
  draft: "bg-surface-2 text-ink-2",
  sent: "bg-[#fdf0dc] text-warn",
  accepted: "bg-ok/10 text-ok",
  declined: "bg-bad/10 text-bad",
  expired: "bg-surface-2 text-ink-2",
  planning: "bg-surface-2 text-ink-2",
  building: "bg-[#e3f0fb] text-[#2563a8]",
  review: "bg-[#fdf0dc] text-warn",
  archived: "bg-surface-2 text-ink-2",
};

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone] ?? TONES.lead}`}>{children}</span>
  );
}
