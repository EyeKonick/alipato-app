import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { SiteForm } from "../site-form";

export const metadata = { title: "Track a site" };
export const instant = false;

export default async function NewSitePage({ searchParams }: PageProps<"/analytics/new">) {
  const { project } = await searchParams;
  const supabase = await createClient();
  const [{ data: projects }, { data: sites }] = await Promise.all([
    supabase.from("projects").select("id, name, kind, domain, live_url, client:clients(company_name)").neq("status", "archived").order("name"),
    supabase.from("sites").select("project_id"),
  ]);
  const taken = new Set((sites ?? []).map((s) => s.project_id));
  const options = (projects ?? [])
    .filter((p) => !taken.has(p.id))
    .map((p) => ({
      id: p.id,
      label: `${(p.client as unknown as { company_name: string } | null)?.company_name ?? "—"} · ${p.name}${p.kind === "demo" ? " (demo)" : ""}`,
      domain: p.domain ?? (p.live_url ? p.live_url.replace(/^https?:\/\//, "").split("/")[0] : null),
    }));
  return (
    <>
      <PageHeader title="Track a site" subtitle="You get a one-line code to paste into the site. No cookies, no banner needed." />
      <Card className="max-w-2xl">
        {options.length ? (
          <SiteForm projects={options} defaultProject={typeof project === "string" ? project : undefined} />
        ) : (
          <p className="text-sm text-ink-2">Every project already has tracking. Add a project first.</p>
        )}
      </Card>
    </>
  );
}
