"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { METHOD_OPTIONS } from "@/lib/types";
import { createInvoice, createRetainer, recordPayment, type FormState } from "./actions";

type Opt = { id: string; company_name: string };


export function InvoiceForm({ clients, today, defaultClient }: { clients: Opt[]; today: string; defaultClient?: string }) {
  const [state, action] = useActionState<FormState, FormData>(createInvoice, {});
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
      <FormError error={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client *">
          <Select name="client_id" defaultValue={defaultClient ?? ""} required>
            <option value="" disabled>Choose a client</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
          </Select>
        </Field>
        <Field label="Type">
          <Select name="kind" defaultValue="other">
            <option value="setup">Setup / project fee</option>
            <option value="down_payment">Down payment</option>
            <option value="final_payment">Final payment</option>
            <option value="retainer">Retainer</option>
            <option value="other">Other (add-on, extra work)</option>
          </Select>
        </Field>
        <Field label="Description *" className="sm:col-span-2"><Input name="description" placeholder="Extra landing page" required /></Field>
        <Field label="Amount (₱) *"><Input name="amount" type="number" min={0} step="0.01" required /></Field>
        <div />
        <Field label="Issue date"><Input name="issue_date" type="date" defaultValue={today} /></Field>
        <Field label="Due date"><Input name="due_date" type="date" defaultValue={today} /></Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>Create invoice</SubmitButton>
        <Link href="/billing" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}

export function PaymentForm({
  invoiceId, defaultAmount, today, clients, members, me,
}: {
  invoiceId: string | null; defaultAmount?: number; today: string; clients?: Opt[];
  members: { id: string; name: string }[]; me: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(recordPayment.bind(null, invoiceId), {});
  return (
    <form action={action} className="space-y-4">
      <FormError error={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        {!invoiceId && clients && (
          <Field label="Client (optional)" className="sm:col-span-2">
            <Select name="client_id" defaultValue="">
              <option value="">— Not tied to a client —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Amount received (₱) *">
          <Input name="amount" type="number" min={0} step="0.01" defaultValue={defaultAmount} required />
        </Field>
        <Field label="Date received"><Input name="paid_on" type="date" defaultValue={today} required /></Field>
        <Field label="Method">
          <Select name="method" defaultValue="gcash">
            {METHOD_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Reference no."><Input name="reference" placeholder="GCash ref, bank ref…" /></Field>
        <Field label="Received by">
          <Select name="received_by" defaultValue={me}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
        </Field>
        <Field label={invoiceId ? "Notes" : "What is it for? *"} className="sm:col-span-2">
          <Textarea name="notes" rows={2} />
        </Field>
      </div>
      <SubmitButton>Record payment</SubmitButton>
    </form>
  );
}

export function RetainerForm({ clients, today }: { clients: Opt[]; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(createRetainer, {});
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
      <FormError error={state.error} />
      <p className="text-sm text-ink-2">
        Agreements create retainers automatically when you set the launch date. Use this for clients you already bill monthly.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client *">
          <Select name="client_id" defaultValue="" required>
            <option value="" disabled>Choose a client</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
          </Select>
        </Field>
        <Field label="Plan name *"><Input name="plan_name" placeholder="Essential Care" required /></Field>
        <Field label="Monthly amount (₱) *"><Input name="amount" type="number" min={0} step="0.01" required /></Field>
        <Field label="First billing date *" hint="Bills on this day every month (last day in shorter months).">
          <Input name="start_date" type="date" defaultValue={today} required />
        </Field>
        <Field label="Grace period (days)"><Input name="grace_days" type="number" min={0} defaultValue={7} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea name="notes" rows={2} /></Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>Add retainer</SubmitButton>
        <Link href="/billing?tab=retainers" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
