"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton } from "@/components/form";
import { CATEGORY_LABELS } from "@/lib/types";
import { saveExpense, saveSubscription, type FormState } from "./actions";

type Opt = { id: string; company_name: string };
type Member = { id: string; name: string };


export type ExpenseRow = { id: string; description: string; category: string; amount: number; spent_on: string; client_id: string | null; paid_by: string | null; receipt_url: string | null };
export type SubscriptionRow = {
  id: string; name: string; vendor: string | null; category: string; amount: number; cycle: string; next_renewal: string;
  auto_renew: boolean; client_id: string | null; paid_by: string | null; active: boolean; notes: string | null;
};

function ClientSelect({ clients, value }: { clients: Opt[]; value?: string | null }) {
  return (
    <Select name="client_id" defaultValue={value ?? ""}>
      <option value="">— Alipato (not for a client) —</option>
      {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
    </Select>
  );
}
function MemberSelect({ members, value }: { members: Member[]; value?: string | null }) {
  return (
    <Select name="paid_by" defaultValue={value ?? ""}>
      <option value="">—</option>
      {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </Select>
  );
}

export function ExpenseForm({ expense, clients, members, today, me }: { expense?: ExpenseRow; clients: Opt[]; members: Member[]; today: string; me: string }) {
  const [state, action] = useActionState<FormState, FormData>(saveExpense.bind(null, expense?.id ?? null), {});
  const e = expense;
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
      <FormError error={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="What was it? *" className="sm:col-span-2"><Input name="description" defaultValue={e?.description} placeholder="Canva Pro, Facebook ads boost…" required /></Field>
        <Field label="Amount (₱) *"><Input name="amount" type="number" min={0} step="0.01" defaultValue={e?.amount} required /></Field>
        <Field label="Date"><Input name="spent_on" type="date" defaultValue={e?.spent_on ?? today} required /></Field>
        <Field label="Category">
          <Select name="category" defaultValue={e?.category ?? "other"}>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Paid by"><MemberSelect members={members} value={e ? e.paid_by : me} /></Field>
        <Field label="For client" hint="Counts against that client's profit." className="sm:col-span-2"><ClientSelect clients={clients} value={e?.client_id} /></Field>
        <Field label="Receipt link" className="sm:col-span-2"><Input name="receipt_url" defaultValue={e?.receipt_url ?? ""} placeholder="Google Drive / photo link" /></Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>{e ? "Save expense" : "Add expense"}</SubmitButton>
        <Link href="/expenses" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}

export function SubscriptionForm({ sub, clients, members, today, me }: { sub?: SubscriptionRow; clients: Opt[]; members: Member[]; today: string; me: string }) {
  const [state, action] = useActionState<FormState, FormData>(saveSubscription.bind(null, sub?.id ?? null), {});
  const s = sub;
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
      <FormError error={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name *"><Input name="name" defaultValue={s?.name} placeholder="hcologistics.com domain" required /></Field>
        <Field label="Vendor"><Input name="vendor" defaultValue={s?.vendor ?? ""} placeholder="Namecheap, Vercel, Hostinger…" /></Field>
        <Field label="Category">
          <Select name="category" defaultValue={s?.category ?? "domain"}>
            {["domain", "hosting", "software", "ads", "other"].map((v) => <option key={v} value={v}>{CATEGORY_LABELS[v]}</option>)}
          </Select>
        </Field>
        <Field label="Billing cycle">
          <Select name="cycle" defaultValue={s?.cycle ?? "yearly"}>
            <option value="yearly">Yearly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </Field>
        <Field label="Cost per cycle (₱) *"><Input name="amount" type="number" min={0} step="0.01" defaultValue={s?.amount} required /></Field>
        <Field label="Next renewal *"><Input name="next_renewal" type="date" defaultValue={s?.next_renewal ?? today} required /></Field>
        <Field label="For client"><ClientSelect clients={clients} value={s?.client_id} /></Field>
        <Field label="Paid by"><MemberSelect members={members} value={s ? s.paid_by : me} /></Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="auto_renew" defaultChecked={s?.auto_renew ?? true} className="accent-[var(--flame-1)]" /> Renews automatically
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="hidden" name="active" value="off" />
          <input type="checkbox" name="active" value="on" defaultChecked={s?.active ?? true} className="accent-[var(--flame-1)]" /> Active
        </label>
        <Field label="Notes" className="sm:col-span-2"><Input name="notes" defaultValue={s?.notes ?? ""} /></Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>{s ? "Save" : "Add subscription"}</SubmitButton>
        <Link href="/expenses?tab=subscriptions" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
