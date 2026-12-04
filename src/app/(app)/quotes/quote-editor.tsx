"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { formatPeso } from "@/lib/format";
import { PAYMENT_TERMS, quoteTotals, type LineItem } from "@/lib/types";
import { saveQuote, type FormState } from "./actions";
import { blankItem, ItemsEditor } from "./items-editor";

export type Template = { id: string; name: string; payment_terms: string; items: LineItem[] };
export type QuoteDraft = {
  id?: string; client_id: string; title: string; project_description: string; quote_date: string;
  valid_until: string; payment_terms: string; items: LineItem[];
};

export function QuoteEditor({
  initial, clients, templates,
}: { initial: QuoteDraft; clients: { id: string; company_name: string }[]; templates: Template[] }) {
  const [q, setQ] = useState(initial);
  const [state, action] = useActionState<FormState, FormData>(saveQuote.bind(null, initial.id ?? null), {});
  const set = (patch: Partial<QuoteDraft>) => setQ((prev) => ({ ...prev, ...patch }));
  const t = quoteTotals(q.items, q.payment_terms);
  const clientName = clients.find((c) => c.id === q.client_id)?.company_name ?? "";

  const applyTemplate = (id: string) => {
    const tpl = templates.find((x) => x.id === id);
    if (!tpl) return;
    if (q.items.some((i) => i.title) && !confirm(`Replace the current items with "${tpl.name}"?`)) return;
    set({
      items: tpl.items.map((i) => ({ ...blankItem(), ...i, qty: i.qty ?? 1 })),
      payment_terms: tpl.payment_terms,
      title: q.title || tpl.name,
    });
  };

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <input type="hidden" name="payload" value={JSON.stringify(q)} />
      <div className="space-y-6">
        <FormError error={state.error} />
        <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
          <Field label="Client *">
            <Select value={q.client_id} onChange={(e) => set({ client_id: e.target.value })} required>
              <option value="" disabled>Choose a client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </Select>
          </Field>
          <Field label="Start from a plan" hint="Fills in the items below. You can change every price.">
            <Select value="" onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Choose a plan…</option>
              {templates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
            </Select>
          </Field>
          <Field label="Quote title *" className="sm:col-span-2">
            <Input value={q.title} onChange={(e) => set({ title: e.target.value })} placeholder="Starter Website + Essential Care" />
          </Field>
          <Field label="Project description (shown on the PDF)" className="sm:col-span-2">
            <Textarea value={q.project_description} rows={3} onChange={(e) => set({ project_description: e.target.value })}
              placeholder={`Development of a mobile- and desktop-ready website for ${clientName || "the client"}…`} />
          </Field>
          <Field label="Quote date"><Input type="date" value={q.quote_date} onChange={(e) => set({ quote_date: e.target.value })} /></Field>
          <Field label="Valid until"><Input type="date" value={q.valid_until} onChange={(e) => set({ valid_until: e.target.value })} /></Field>
        </section>
        <section>
          <h2 className="mb-3 text-sm font-medium text-ink-2">Line items</h2>
          <ItemsEditor items={q.items} onChange={(items) => set({ items })} />
        </section>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <section className="rounded-xl border border-line bg-surface p-5">
          <Field label="Payment terms">
            <Select value={q.payment_terms} onChange={(e) => set({ payment_terms: e.target.value })}>
              {PAYMENT_TERMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
          </Field>
          <dl className="mt-5 space-y-2 text-sm">
            <Row label="One-time total" value={formatPeso(t.oneTime)} />
            {t.monthly > 0 && <Row label="Monthly retainer" value={`${formatPeso(t.monthly)}/mo`} />}
            {q.payment_terms === "split_50_50" && <Row label="Final 50% on deployment" value={formatPeso(t.final)} />}
            <div className="flex justify-between border-t border-line pt-3 font-semibold">
              <dt>Due upon approval</dt><dd className="flame-text">{formatPeso(t.dueNow)}</dd>
            </div>
          </dl>
        </section>
        <div className="flex items-center gap-3">
          <SubmitButton>{initial.id ? "Save quote" : "Create quote"}</SubmitButton>
          <Link href={initial.id ? `/quotes/${initial.id}` : "/quotes"} className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><dt className="text-ink-2">{label}</dt><dd>{value}</dd></div>;
}
