"use client";
import { useState } from "react";
import { axisLabel, fmt, niceTicks, type Unit } from "./scale";

const H = 200;
const PAD = { top: 16, right: 16, bottom: 26, left: 56 };

/** One series over time; nulls (future months) are left off. Crosshair snaps to the nearest month. */
export function LineChart({ labels, values, color, name, unit = "peso" }: { labels: string[]; values: (number | null)[]; color: string; name: string; unit?: Unit }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const known = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  const { top, ticks } = niceTicks(Math.max(0, ...known.map((p) => p.v)), 4, unit);
  const step = plotW / Math.max(1, labels.length - 1);
  const every = Math.max(1, Math.ceil(labels.length / 12)); // at most ~12 axis labels
  const x = (i: number) => PAD.left + i * step;
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const line = known.map((p, k) => `${k ? "L" : "M"}${x(p.i)},${y(p.v)}`).join(" ");
  const area = known.length ? `${line} L${x(known.at(-1)!.i)},${y(0)} L${x(known[0].i)},${y(0)} Z` : "";
  const last = known.at(-1);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left) / box.width) * (labels.length - 1));
    setHover(values[i] === null ? null : Math.max(0, Math.min(labels.length - 1, i)));
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${name} over time`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--ink-2)">{axisLabel(t, top, unit)}</text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % every === 0 ? (
            <text key={`${l}-${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--ink-2)">{l}</text>
          ) : null,
        )}
        {area && <path d={area} fill={color} opacity={0.1} />}
        {line && <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
        {hover !== null && values[hover] !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} stroke="var(--ink-2)" strokeWidth={1} opacity={0.4} />
            <circle cx={x(hover)} cy={y(values[hover]!)} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
        {last && hover === null && (
          <>
            <circle cx={x(last.i)} cy={y(last.v)} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
            <text x={x(last.i)} y={y(last.v) - 12} textAnchor={last.i > labels.length - 3 ? "end" : "middle"} fontSize={12} fontWeight={600} fill="var(--ink)">
              {fmt(last.v, unit)}
            </text>
          </>
        )}
        <rect x={PAD.left - step / 2} y={PAD.top} width={plotW + step} height={plotH} fill="transparent"
          onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
      </svg>
      {hover !== null && values[hover] !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: hover > labels.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}
        >
          <p className="text-ink-2">{labels[hover]}</p>
          <p className="font-semibold tabular-nums">{fmt(values[hover]!, unit)}</p>
          <p className="text-ink-2">{name}</p>
        </div>
      )}
    </div>
  );
}
