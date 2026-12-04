import Link from "next/link";
import { Field, Input } from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { saveCompany, saveDiscord, saveProfile } from "./actions";
import { SettingsForm } from "./forms";

export const metadata = { title: "Settings" };
export const instant = false;

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: s }, { data: team }] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("profiles").select("id, full_name, email, active, created_at").order("created_at"),
  ]);
  const me = team?.find((p) => p.id === user!.id);

  return (
    <>
      <PageHeader title="Settings" subtitle="Your profile, company details on PDFs, and where alerts go." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Your profile">
          <SettingsForm action={saveProfile} submit="Save name">
            <Field label="Name shown to the team"><Input name="full_name" defaultValue={me?.full_name ?? ""} required /></Field>
            <p className="text-xs text-ink-2">Signed in as {user!.email}. Passwords are changed in Supabase.</p>
          </SettingsForm>
        </Card>

        <Card title="Discord alerts">
          <SettingsForm action={saveDiscord} submit="Save and send test">
            <Field
              label="Channel webhook URL"
              hint="In Discord: channel settings → Integrations → Webhooks → New Webhook → Copy Webhook URL. Leave empty to turn alerts off."
            >
              <Input name="discord_webhook_url" type="url" defaultValue={s?.discord_webhook_url ?? ""} placeholder="https://discord.com/api/webhooks/…" autoComplete="off" />
            </Field>
            <p className="text-xs text-ink-2">
              Posts: tasks assigned, payments received, quotes accepted, agreements signed, launches, and an 8:00 AM digest of
              due tasks, invoices and renewals.
            </p>
          </SettingsForm>
        </Card>

        <Card title="Company details on PDFs">
          <SettingsForm action={saveCompany} submit="Save company details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company name" className="sm:col-span-2"><Input name="company_name" defaultValue={s?.company_name ?? ""} required /></Field>
              <Field label="Email"><Input name="company_email" type="email" defaultValue={s?.company_email ?? ""} /></Field>
              <Field label="Phone"><Input name="company_phone" defaultValue={s?.company_phone ?? ""} /></Field>
              <Field label="Website" className="sm:col-span-2"><Input name="company_website" defaultValue={s?.company_website ?? ""} /></Field>
            </div>
          </SettingsForm>
        </Card>

        <Card title="Team">
          <ul className="divide-y divide-line text-sm">
            {(team ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-medium">{p.full_name || p.email.split("@")[0]}{p.id === user!.id && <span className="text-ink-2"> (you)</span>}</span>
                  <span className="block truncate text-xs text-ink-2">{p.email.endsWith("@alipatosolutions.com") ? `username: ${p.email.split("@")[0]}` : p.email}</span>
                </span>
                {!p.active && <span className="text-xs text-ink-2">inactive</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-2">
            New members are added in Supabase → Authentication → Add user, as <code>username@alipatosolutions.com</code> with Auto Confirm.
            Plan templates live in <Link href="/quotes/templates" className="text-flame-1 hover:underline">Quotes → Plans</Link>.
          </p>
        </Card>
      </div>
    </>
  );
}
