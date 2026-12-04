import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { Badge, ButtonLink, Card, Empty, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { projectStatusLabel } from "@/lib/types";

export const metadata = { title: "Projects" };
export const instant = false;

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const { kind } = await searchParams;
  const filter = kind === "demo" || kind === "production" ? kind : "";
  const supabase = await createClient();
  let q = supabase
    .from("projects")
    .select("id, name, kind, status, demo_url, live_url, launch_date, client:clients(id, company_name)")
    .order("created_at", { ascending: false });
  if (filter) q = q.eq("kind", filter);
  const { data } = await q;

  const tabs = [["", "All"], ["demo", "Demos"], ["production", "Production"]] as const;
  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Demos you've built for prospects and sites you've deployed."
        action={<ButtonLink href="/projects/new"><Plus className="h-4 w-4" /> New project</ButtonLink>}
      />
      <div className="mb-4 flex gap-2">
        {tabs.map(([v, label]) => (
          <Link key={v} href={v ? `/projects?kind=${v}` : "/projects"}
            className={`rounded-full px-3 py-1 text-xs ${filter === v ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        {data?.length ? (
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3 font-medium">Project</th><th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Site</th><th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Launch</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((p) => {
                const c = p.client as unknown as { id: string; company_name: string } | null;
                const site = p.live_url || p.demo_url;
                return (
                  <tr key={p.id} className="hover:bg-surface-2/60">
                    <td className="px-5 py-3">
                      <Link href={`/projects/${p.id}`} className="font-medium hover:text-flame-1">{p.name}</Link>
                      {c && <p className="text-xs text-ink-2">{c.company_name}</p>}
                    </td>
                    <td className="px-5 py-3 text-ink-2">{p.kind === "demo" ? "Demo" : "Production"}</td>
                    <td className="px-5 py-3">
                      {site ? (
                        <a href={site} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-2 hover:text-flame-1">
                          {site.replace(/^https?:\/\//, "")} <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : "—"}
                    </td>
                    <td className="px-5 py-3"><Badge tone={p.status}>{projectStatusLabel(p.status)}</Badge></td>
                    <td className="px-5 py-3 text-ink-2">{p.launch_date ? formatDate(p.launch_date) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No projects yet.</Empty>}
      </Card>
    </>
  );
}
