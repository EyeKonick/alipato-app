import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckSquare, ExternalLink, FileText, Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { projectStatusLabel } from "@/lib/types";
import { deleteProject } from "../actions";

export const instant = false;

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projects")
    .select("*, client:clients(id, company_name), project_members(profiles(full_name, email))")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const { data: site } = await supabase.from("sites").select("id, domain").eq("project_id", id).maybeSingle();
  const client = p.client as { id: string; company_name: string };
  const members = ((p.project_members ?? []) as unknown as { profiles: { full_name: string; email: string } | null }[])
    .map((m) => m.profiles && (m.profiles.full_name || m.profiles.email.split("@")[0]))
    .filter(Boolean);

  const link = (u: string | null) =>
    u ? (
      <a href={u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-flame-1 hover:underline">
        {u.replace(/^https?:\/\//, "")} <ExternalLink className="h-3 w-3" />
      </a>
    ) : "—";

  const rows: [string, React.ReactNode][] = [
    ["Client", <Link key="c" href={`/clients/${client.id}`} className="hover:text-flame-1">{client.company_name}</Link>],
    ["Type", p.kind === "demo" ? "Demo" : "Production"],
    ["Demo URL", link(p.demo_url)],
    ["Live URL", link(p.live_url)],
    ["Domain", p.domain ?? "—"],
    ["Hosting", p.host ?? "—"],
    ["Repository", link(p.repo_url)],
    ["Start date", p.start_date ? formatDate(p.start_date) : "—"],
    ["Launch date", p.launch_date ? formatDate(p.launch_date) : "—"],
    ["Members", members.length ? members.join(", ") : "—"],
  ];

  return (
    <>
      <PageHeader
        title={p.name}
        subtitle={client.company_name}
        action={
          <div className="flex gap-2">
            <ButtonLink variant="ghost" href={`/projects/${id}/edit`}><Pencil className="h-4 w-4" /> Edit</ButtonLink>
            <ButtonLink variant="ghost" href={`/tasks/new?client=${client.id}&project=${id}`}><CheckSquare className="h-4 w-4" /> Add task</ButtonLink>
            <ButtonLink href={`/quotes/new?client=${client.id}`}><FileText className="h-4 w-4" /> New quote</ButtonLink>
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Details" className="lg:col-span-2">
          <div className="mb-4"><Badge tone={p.status}>{projectStatusLabel(p.status)}</Badge></div>
          <dl className="space-y-2.5 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-3 gap-2">
                <dt className="text-ink-2">{k}</dt>
                <dd className="col-span-2 break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {p.notes && <p className="mt-4 whitespace-pre-wrap border-t border-line pt-4 text-sm">{p.notes}</p>}
        </Card>
        <Card title="Site analytics">
          {site ? (
            <>
              <p className="text-sm text-ink-2">Tracking {site.domain}.</p>
              <Link href={`/analytics/${site.id}`} className="m-arrow-link mt-3 inline-block text-sm text-flame-1 hover:text-ink">Open analytics <span aria-hidden>→</span></Link>
            </>
          ) : (
            <>
              <p className="text-sm text-ink-2">Count visitors, calls and Messenger clicks on this site with one line of code.</p>
              <Link href={`/analytics/new?project=${id}`} className="m-arrow-link mt-3 inline-block text-sm text-flame-1 hover:text-ink">Set up tracking <span aria-hidden>→</span></Link>
            </>
          )}
        </Card>
      </div>
      <form action={deleteProject.bind(null, id, client.id)} className="mt-4">
        <ConfirmButton message={`Delete project ${p.name}?`}>Delete project</ConfirmButton>
      </form>
    </>
  );
}
