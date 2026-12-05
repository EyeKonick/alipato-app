"use client";
import { useState } from "react";
import { axisLabel, fmt, niceTicks, type Unit } from "./scale";

export type Series = { name: string; color: string; values: number[] };

const H = 220;
const PAD = { top: 12, right: 8, bottom: 26, left: 56 };
const BAR = 20; // ≤ 24px thick
const GAP = 2; // surface gap between touching bars

/** Grouped columns, one group per label. Hover a group for every series' value. */
export function ColumnChart({ labels, series, height = H, unit = "peso" }: { labels: string[]; series: Series[]; height?: number; unit?: Unit }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const plotW = W - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const max = Math.max(0, ...series.flatMap((s) => s.values));
  const { top, ticks } = niceTicks(max, 4, unit);
  const band = plotW / labels.length;
  const groupW = series.length * BAR + (series.length - 1) * GAP;
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;

  return (
    <div className="relative">
      {series.length > 1 && (
        <div className="mb-2 flex gap-4 text-xs text-ink-2">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={series.map((s) => s.name).join(" and ") + " by month"}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--ink-2)">{axisLabel(t, top, unit)}</text>
          </g>
        ))}
        {labels.map((label, i) => {
          const x0 = PAD.left + i * band + (band - groupW) / 2;
          return (
            <g key={label}>
              {hover === i && <rect x={PAD.left + i * band} y={PAD.top} width={band} height={plotH} fill="var(--surface-2)" opacity={0.7} />}
              {series.map((s, k) => {
                const v = s.values[i] ?? 0;
                const h = Math.max(0, y(0) - y(v));
                const x = x0 + k * (BAR + GAP);
                const r = Math.min(BAR / 2, h);
                // Rounded data-end, square at the baseline
                const d = h <= 0 ? "" : `M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + BAR - r} Q${x + BAR},${y(v)} ${x + BAR},${y(v) + r} V${y(0)} Z`;
                return d ? <path key={s.name} d={d} fill={s.color} /> : null;
              })}
              <text x={PAD.left + i * band + band / 2} y={height - 8} textAnchor="middle" fontSize={11} fill="var(--ink-2)">{label}</text>
              <rect
                x={PAD.left + i * band} y={PAD.top} width={band} height={plotH} fill="transparent" tabIndex={0}
                aria-label={`${label}: ${series.map((s) => `${s.name} ${fmt(s.values[i] ?? 0, unit)}`).join(", ")}`}
                onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                style={{ outline: "none" }}
              />
            </g>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--ink-2)" strokeWidth={1} opacity={0.4} />
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-6 z-10 min-w-36 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
          style={{
            left: `${((PAD.left + (hover + 0.5) * band) / W) * 100}%`,
            transform: hover > labels.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
          }}
        >
          <p className="mb-1 text-ink-2">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-2"><span className="h-0.5 w-3" style={{ background: s.color }} />{s.name}</span>
              <span className="font-semibold tabular-nums text-ink">{fmt(s.values[hover] ?? 0, unit)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
