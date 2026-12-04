"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { STAGES } from "@/lib/types";
import { saveClient, type FormState } from "./actions";

export type ClientRow = {
  id: string; company_name: string; industry: string | null; contact_name: string | null;
  contact_position: string | null; phone: string | null; email: string | null; facebook: string | null;
  address: string | null; lead_source: string | null; stage: string; owner_id: string | null; notes: string | null;
};

export function ClientForm({ client, members }: { client?: ClientRow; members: { id: string; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveClient.bind(null, client?.id ?? null), {});
  const c = client;
  return (
    <form action={action} className="max-w-3xl space-y-6">
      <FormError error={state.error} />
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Company / business name *" className="sm:col-span-2">
          <Input name="company_name" defaultValue={c?.company_name} required autoFocus={!c} />
        </Field>
        <Field label="Industry"><Input name="industry" defaultValue={c?.industry ?? ""} placeholder="Logistics, clinic, salon…" /></Field>
        <Field label="Lead source"><Input name="lead_source" defaultValue={c?.lead_source ?? ""} placeholder="Facebook outreach, referral…" /></Field>
        <Field label="Stage">
          <Select name="stage" defaultValue={c?.stage ?? "lead"}>
            {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </Field>
        <Field label="Handled by">
          <Select name="owner_id" defaultValue={c?.owner_id ?? ""}>
            <option value="">—</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
        </Field>
      </section>
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Contact person"><Input name="contact_name" defaultValue={c?.contact_name ?? ""} /></Field>
        <Field label="Position"><Input name="contact_position" defaultValue={c?.contact_position ?? ""} placeholder="CEO, Owner…" /></Field>
        <Field label="Phone"><Input name="phone" defaultValue={c?.phone ?? ""} /></Field>
        <Field label="Email"><Input name="email" type="email" defaultValue={c?.email ?? ""} /></Field>
        <Field label="Facebook page / Messenger"><Input name="facebook" defaultValue={c?.facebook ?? ""} /></Field>
        <Field label="Address"><Input name="address" defaultValue={c?.address ?? ""} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea name="notes" defaultValue={c?.notes ?? ""} rows={4} /></Field>
      </section>
      <div className="flex items-center gap-3">
        <SubmitButton>{c ? "Save changes" : "Add client"}</SubmitButton>
        <Link href={c ? `/clients/${c.id}` : "/clients"} className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
