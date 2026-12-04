"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton } from "@/components/form";
import { saveSite, type FormState } from "./actions";

export function SiteForm({
  site, projects, defaultProject,
}: {
  site?: { id: string; domain: string; alt_domains: string[] };
  projects?: { id: string; label: string; domain: string | null }[];
  defaultProject?: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveSite.bind(null, site?.id ?? null), {});
  const pre = projects?.find((p) => p.id === defaultProject);
  return (
    <form action={action} className="space-y-4">
      <FormError error={state.error} />
      {projects && (
        <Field label="Project *">
          <Select name="project_id" defaultValue={defaultProject ?? ""} required>
            <option value="" disabled>Choose a project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Live domain *" hint="Visits are only counted from this domain and its subdomains.">
        <Input name="domain" defaultValue={site?.domain ?? pre?.domain ?? ""} placeholder="hcologistics.com" required />
      </Field>
      <Field label="Other addresses" hint="Optional: the demo or Vercel address, separated by commas.">
        <Input name="alt_domains" defaultValue={site?.alt_domains.join(", ") ?? ""} placeholder="hco-demo.vercel.app" />
      </Field>
      <div className="flex items-center gap-3">
        <SubmitButton>{site ? "Save addresses" : "Create tracking code"}</SubmitButton>
        {!site && <Link href="/analytics" className="text-sm text-ink-2 hover:text-ink">Cancel</Link>}
      </div>
    </form>
  );
}
