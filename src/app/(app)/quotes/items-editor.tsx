"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Input, Select, Textarea } from "@/components/form";
import { formatPeso } from "@/lib/format";
import { blankItem, type LineItem } from "@/lib/types";

export { blankItem };

export function ItemsEditor({ items, onChange }: { items: LineItem[]; onChange: (items: LineItem[]) => void }) {
  const update = (i: number, patch: Partial<LineItem>) => onChange(items.map((it, n) => (n === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-line bg-surface p-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <label className="text-sm sm:col-span-6">
              <span className="text-ink-2">Item</span>
              <Input value={it.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Starter Mobile & Desktop Website" />
            </label>
            <label className="text-sm sm:col-span-6">
              <span className="text-ink-2">Label under the item</span>
              <Input value={it.subtitle} onChange={(e) => update(i, { subtitle: e.target.value })} placeholder="TIER 01 · STARTER PACKAGE · SETUP FEE" />
            </label>
            <label className="text-sm sm:col-span-12">
              <span className="text-ink-2">What&apos;s included (one per line)</span>
              <Textarea rows={Math.max(3, it.bullets.length + 1)} value={it.bullets.join("\n")}
                onChange={(e) => update(i, { bullets: e.target.value.split("\n") })} />
            </label>
            <label className="text-sm sm:col-span-4">
              <span className="text-ink-2">Billing</span>
              <Select value={it.billing} onChange={(e) => update(i, { billing: e.target.value as LineItem["billing"] })}>
                <option value="one_time">One-time</option>
                <option value="monthly">Monthly</option>
              </Select>
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="text-ink-2">Qty</span>
              <Input type="number" min={0} step="1" value={it.qty} onChange={(e) => update(i, { qty: Number(e.target.value) })} />
            </label>
            <label className="text-sm sm:col-span-3">
              <span className="text-ink-2">Price (₱)</span>
              <Input type="number" min={0} step="0.01" value={it.unit_price} onChange={(e) => update(i, { unit_price: Number(e.target.value) })} />
            </label>
            <div className="flex items-end justify-between gap-2 text-sm sm:col-span-3">
              <span className="pb-2 font-medium">
                {formatPeso(it.qty * it.unit_price)}{it.billing === "monthly" && <span className="text-ink-2">/mo</span>}
              </span>
              <span className="flex pb-1">
                <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></IconBtn>
                <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
                <IconBtn label="Remove" onClick={() => onChange(items.filter((_, n) => n !== i))}><Trash2 className="h-4 w-4 text-bad" /></IconBtn>
              </span>
            </div>
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <button type="button" onClick={() => onChange([...items, blankItem()])}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line px-3 py-2 text-sm text-ink-2 hover:text-ink">
          <Plus className="h-4 w-4" /> One-time item
        </button>
        <button type="button" onClick={() => onChange([...items, blankItem("monthly")])}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line px-3 py-2 text-sm text-ink-2 hover:text-ink">
          <Plus className="h-4 w-4" /> Monthly item
        </button>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="rounded-md p-1.5 text-ink-2 hover:bg-surface-2 disabled:opacity-30">
      {children}
    </button>
  );
}
