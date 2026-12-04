"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { PROJECT_STATUSES } from "@/lib/types";
import { saveProject, type FormState } from "./actions";

export type ProjectRow = {
  id: string; client_id: string; name: string; kind: string; status: string; demo_url: string | null;
  live_url: string | null; domain: string | null; host: string | null; repo_url: string | null;
  start_date: string | null; launch_date: string | null; notes: string | null;
};

export function ProjectForm({
  project, clients, members, memberIds = [], defaultClient,
}: {
  project?: ProjectRow; clients: { id: string; company_name: string }[];
  members: { id: string; name: string }[]; memberIds?: string[]; defaultClient?: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveProject.bind(null, project?.id ?? null), {});
  const p = project;
  return (
    <form action={action} className="max-w-3xl space-y-6">
      <FormError error={state.error} />
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Client *">
          <Select name="client_id" defaultValue={p?.client_id ?? defaultClient ?? ""} required>
            <option value="" disabled>Choose a client</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
          </Select>
        </Field>
        <Field label="Project name *"><Input name="name" defaultValue={p?.name} placeholder="Company website" required /></Field>
        <Field label="Type">
          <Select name="kind" defaultValue={p?.kind ?? "production"}>
            <option value="demo">Demo (to show the client)</option>
            <option value="production">Production (paid build)</option>
          </Select>
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={p?.status ?? "planning"}>
            {PROJECT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </Field>
      </section>
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Demo URL"><Input name="demo_url" defaultValue={p?.demo_url ?? ""} placeholder="client-demo.vercel.app" /></Field>
        <Field label="Live URL"><Input name="live_url" defaultValue={p?.live_url ?? ""} placeholder="clientbusiness.com" /></Field>
        <Field label="Domain"><Input name="domain" defaultValue={p?.domain ?? ""} placeholder="clientbusiness.com" /></Field>
        <Field label="Hosting"><Input name="host" defaultValue={p?.host ?? "Vercel"} /></Field>
        <Field label="Repository" className="sm:col-span-2"><Input name="repo_url" defaultValue={p?.repo_url ?? ""} placeholder="github.com/alipato/…" /></Field>
        <Field label="Start date"><Input type="date" name="start_date" defaultValue={p?.start_date ?? ""} /></Field>
        <Field label="Launch date" hint="Retainer billing starts from this date."><Input type="date" name="launch_date" defaultValue={p?.launch_date ?? ""} /></Field>
      </section>
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="text-sm text-ink-2">Assigned members</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {members.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="members" value={m.id} defaultChecked={memberIds.includes(m.id)} className="accent-[var(--flame-1)]" />
                {m.name}
              </label>
            ))}
          </div>
        </div>
        <Field label="Notes"><Textarea name="notes" defaultValue={p?.notes ?? ""} rows={4} /></Field>
      </section>
      <div className="flex items-center gap-3">
        <SubmitButton>{p ? "Save changes" : "Create project"}</SubmitButton>
        <Link href={p ? `/projects/${p.id}` : "/projects"} className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
