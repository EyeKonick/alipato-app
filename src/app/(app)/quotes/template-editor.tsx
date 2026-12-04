"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, FormError, Input, Select, SubmitButton } from "@/components/form";
import { PAYMENT_TERMS, type LineItem } from "@/lib/types";
import { saveTemplate, type FormState } from "./actions";
import { blankItem, ItemsEditor } from "./items-editor";

export type TemplateDraft = { id?: string; name: string; description: string; payment_terms: string; items: LineItem[] };

export function TemplateEditor({ initial }: { initial: TemplateDraft }) {
  const [t, setT] = useState<TemplateDraft>({
    ...initial,
    items: initial.items.length ? initial.items.map((i) => ({ ...blankItem(), ...i })) : [blankItem()],
  });
  const [state, action] = useActionState<FormState, FormData>(saveTemplate.bind(null, initial.id ?? null), {});
  const set = (patch: Partial<TemplateDraft>) => setT((p) => ({ ...p, ...patch }));
  return (
    <form action={action} className="max-w-4xl space-y-6">
      <input type="hidden" name="payload" value={JSON.stringify(t)} />
      <FormError error={state.error} />
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Plan name *"><Input value={t.name} onChange={(e) => set({ name: e.target.value })} placeholder="Tier 01 · Starter" /></Field>
        <Field label="Default payment terms">
          <Select value={t.payment_terms} onChange={(e) => set({ payment_terms: e.target.value })}>
            {PAYMENT_TERMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        </Field>
        <Field label="Short description" className="sm:col-span-2">
          <Input value={t.description} onChange={(e) => set({ description: e.target.value })} placeholder="One-page site with Essential Care" />
        </Field>
      </section>
      <ItemsEditor items={t.items} onChange={(items) => set({ items })} />
      <div className="flex items-center gap-3">
        <SubmitButton>{initial.id ? "Save plan" : "Create plan"}</SubmitButton>
        <Link href="/quotes/templates" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
