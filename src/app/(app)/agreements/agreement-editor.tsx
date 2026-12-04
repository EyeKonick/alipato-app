"use client";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import type { Section } from "@/lib/agreement-template";
import { formatPeso } from "@/lib/format";
import { PAYMENT_TERMS } from "@/lib/types";
import { saveAgreement, type FormState } from "./actions";

export type AgreementDraft = {
  title: string; agreement_date: string; client_rep_name: string; client_rep_position: string;
  alipato_rep_name: string; alipato_rep_position: string; total_project_fee: number; monthly_retainer: number;
  payment_terms: string; retainer_start: string; grace_days: number; sections: Section[];
};

export function AgreementEditor({ id, initial }: { id: string; initial: AgreementDraft }) {
  const [a, setA] = useState(initial);
  const [state, action] = useActionState<FormState, FormData>(saveAgreement.bind(null, id), {});
  const set = (patch: Partial<AgreementDraft>) => setA((p) => ({ ...p, ...patch }));
  const setSection = (i: number, patch: Partial<Section>) =>
    set({ sections: a.sections.map((s, n) => (n === i ? { ...s, ...patch } : s)) });
  const move = (i: number, d: -1 | 1) => {
    const next = [...a.sections];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set({ sections: next });
  };
  const half = Math.round(a.total_project_fee * 50) / 100;

  return (
    <form action={action} className="max-w-4xl space-y-6">
      <input type="hidden" name="payload" value={JSON.stringify(a)} />
      <FormError error={state.error} />
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Agreement subtitle" className="sm:col-span-2" hint="Shown under the main title, e.g. Custom Corporate Logistics Development">
          <Input value={a.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Agreement date"><Input type="date" value={a.agreement_date} onChange={(e) => set({ agreement_date: e.target.value })} /></Field>
        <Field label="Launch date (retainer starts)" hint="Leave empty until you know it. You can set it later.">
          <Input type="date" value={a.retainer_start} onChange={(e) => set({ retainer_start: e.target.value })} />
        </Field>
        <Field label="Total project fee (₱)">
          <Input type="number" min={0} step="0.01" value={a.total_project_fee} onChange={(e) => set({ total_project_fee: Number(e.target.value) })} />
        </Field>
        <Field label="Monthly retainer (₱)">
          <Input type="number" min={0} step="0.01" value={a.monthly_retainer} onChange={(e) => set({ monthly_retainer: Number(e.target.value) })} />
        </Field>
        <Field label="Payment terms" hint={a.payment_terms === "split_50_50" ? `Initial ${formatPeso(half)} · Final ${formatPeso(a.total_project_fee - half)}` : undefined}>
          <Select value={a.payment_terms} onChange={(e) => set({ payment_terms: e.target.value })}>
            {PAYMENT_TERMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        </Field>
        <Field label="Grace period (days)">
          <Input type="number" min={0} value={a.grace_days} onChange={(e) => set({ grace_days: Number(e.target.value) })} />
        </Field>
      </section>

      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Client representative"><Input value={a.client_rep_name} onChange={(e) => set({ client_rep_name: e.target.value })} /></Field>
        <Field label="Position"><Input value={a.client_rep_position} onChange={(e) => set({ client_rep_position: e.target.value })} /></Field>
        <Field label="Alipato representative"><Input value={a.alipato_rep_name} onChange={(e) => set({ alipato_rep_name: e.target.value })} /></Field>
        <Field label="Position"><Input value={a.alipato_rep_position} onChange={(e) => set({ alipato_rep_position: e.target.value })} /></Field>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-medium text-ink-2">Sections</h2>
          <p className="text-xs text-ink-2">Wrap text in **double asterisks** to make it bold on the PDF. Each line starts a new paragraph.</p>
        </div>
        {a.sections.map((s, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-end gap-2">
              <label className="flex-1 text-sm">
                <span className="text-ink-2">{String(i + 1).padStart(2, "0")} / Heading</span>
                <Input value={s.heading} onChange={(e) => setSection(i, { heading: e.target.value })} />
              </label>
              <div className="flex pb-1">
                <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></IconBtn>
                <IconBtn label="Move down" disabled={i === a.sections.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
                <IconBtn label="Remove" onClick={() => set({ sections: a.sections.filter((_, n) => n !== i) })}><Trash2 className="h-4 w-4 text-bad" /></IconBtn>
              </div>
            </div>
            <Textarea className="mt-2" rows={5} value={s.body} onChange={(e) => setSection(i, { body: e.target.value })} />
          </div>
        ))}
        <button type="button" onClick={() => set({ sections: [...a.sections, { heading: "", body: "" }] })}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line px-3 py-2 text-sm text-ink-2 hover:text-ink">
          <Plus className="h-4 w-4" /> Add section
        </button>
      </section>

      <div className="flex items-center gap-3">
        <SubmitButton>Save agreement</SubmitButton>
        <Link href={`/agreements/${id}`} className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="rounded-md p-1.5 text-ink-2 hover:bg-surface-2 disabled:opacity-30">{children}</button>
  );
}
