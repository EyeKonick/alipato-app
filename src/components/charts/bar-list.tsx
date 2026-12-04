import { fmt, type Unit } from "./scale";

/** Horizontal bars for a ranked breakdown; the value sits at each bar's tip. */
export function BarList({ rows, color, empty = "Nothing yet.", unit = "peso" }: { rows: { label: string; value: number }[]; color: string; empty?: string; unit?: Unit }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || max <= 0) return <p className="py-6 text-center text-sm text-ink-2">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm" title={`${r.label}: ${fmt(r.value, unit)}`}>
          <span className="truncate text-ink-2">{r.label}</span>
          <span className="flex items-center gap-2">
            <span className="h-3 rounded-r" style={{ width: `${Math.max(1, (r.value / max) * 75)}%`, background: color }} />
            <span className="shrink-0 tabular-nums">{fmt(r.value, unit)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
