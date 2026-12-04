import { formatPeso } from "@/lib/format";

/** What a chart counts: pesos (₱2,800) or plain numbers (visits, clicks). */
export type Unit = "peso" | "count";

export const fmt = (v: number, unit: Unit = "peso") => (unit === "peso" ? formatPeso(v) : v.toLocaleString("en-PH"));

/** A "nice" y-axis: 0 up to a round maximum, with ~4 evenly spaced ticks. */
export function niceTicks(max: number, count = 4, unit: Unit = "peso") {
  if (max <= 0) return unit === "count" ? { top: 4, ticks: [0, 1, 2, 3, 4] } : { top: 1000, ticks: [0, 250, 500, 750, 1000] };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  if (unit === "count") step = Math.max(1, Math.ceil(step));
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

/** Axis labels: in full under 10,000, compact above (₱10K, ₱1.2M). */
export function axisPeso(v: number, top: number) {
  if (top < 10000) return `₱${v.toLocaleString("en-PH")}`;
  if (v >= 1_000_000) return `₱${+(v / 1_000_000).toFixed(1)}M`;
  return `₱${+(v / 1000).toFixed(1)}K`;
}

export function axisLabel(v: number, top: number, unit: Unit = "peso") {
  if (unit === "peso") return axisPeso(v, top);
  if (top < 10000) return v.toLocaleString("en-PH");
  return v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}M` : `${+(v / 1000).toFixed(1)}K`;
}
