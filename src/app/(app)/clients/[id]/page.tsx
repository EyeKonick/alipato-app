import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, FolderPlus, Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { Badge, ButtonLink, Card, Empty, PageHeader } from "@/components/ui";
import { formatDate, formatPeso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { projectStatusLabel, quoteStatusLabel, quoteTotals, STAGES } from "@/lib/types";
import { deleteClient, setClientStage } from "../actions";

export const instant = false;

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: c }, { data: projects }, { data: quotes }] = await Promise.all([
    supabase.from("clients").select("*, owner:profiles(full_name, email)").eq("id", id).maybeSingle(),
    supabase.from("projects").select("id, name, kind, status, demo_url, live_url, launch_date").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("quotes").select("id, number, title, status, quote_date, payment_terms, quote_items(billing, qty, unit_price)").eq("client_id", id).order("created_at", { ascending: false }),
  ]);
  if (!c) notFound();
  const owner = c.owner as { full_name: string; email: string } | null;

  const details: [string, string | null][] = [
    ["Contact", [c.contact_name, c.contact_position].filter(Boolean).join(" · ") || null],
    ["Phone", c.phone], ["Email", c.email], ["Facebook", c.facebook], ["Address", c.address],
    ["Industry", c.industry], ["Lead source", c.lead_source],
    ["Handled by", owner ? owner.full_name || owner.email.split("@")[0] : null],
  ];

  return (
    <>
      <PageHeader
        title={c.company_name}
        subtitle={c.industry ?? undefined}
        action={
          <div className="flex gap-2">
            <ButtonLink variant="ghost" href={`/clients/${id}/edit`}><Pencil className="h-4 w-4" /> Edit</ButtonLink>
            <ButtonLink variant="ghost" href={`/projects/new?client=${id}`}><FolderPlus className="h-4 w-4" /> Project</ButtonLink>
            <ButtonLink href={`/quotes/new?client=${id}`}><FileText className="h-4 w-4" /> New quote</ButtonLink>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card title="Stage">
            <form action={setClientStage.bind(null, id)} className="flex flex-wrap gap-1.5">
              {STAGES.map((s) => (
                <button key={s.value} name="stage" value={s.value}
                  className={`rounded-full px-3 py-1 text-xs ${c.stage === s.value ? "bg-ink text-white" : "border border-line text-ink-2 hover:text-ink"}`}>
                  {s.label}
                </button>
              ))}
            </form>
          </Card>
          <Card title="Details">
            <dl className="space-y-2.5 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 gap-2">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="col-span-2 break-words">{v ?? "—"}</dd>
                </div>
              ))}
            </dl>
            {c.notes && <p className="mt-4 whitespace-pre-wrap border-t border-line pt-4 text-sm">{c.notes}</p>}
          </Card>
          <form action={deleteClient.bind(null, id)}>
            <ConfirmButton message={`Delete ${c.company_name}? Their projects and quotes are deleted too.`}>Delete client</ConfirmButton>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card title="Projects & demos">
            {projects?.length ? (
              <ul className="divide-y divide-line text-sm">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link href={`/projects/${p.id}`} className="font-medium hover:text-flame-1">{p.name}</Link>
                      <p className="text-xs text-ink-2">
                        {p.kind === "demo" ? "Demo" : "Production"}
                        {(p.live_url || p.demo_url) && <> · {(p.live_url || p.demo_url)!.replace(/^https?:\/\//, "")}</>}
                      </p>
                    </div>
                    <Badge tone={p.status}>{projectStatusLabel(p.status)}</Badge>
                  </li>
                ))}
              </ul>
            ) : <Empty>No projects yet.</Empty>}
          </Card>
          <Card title="Quotes">
            {quotes?.length ? (
              <ul className="divide-y divide-line text-sm">
                {quotes.map((q) => {
                  const t = quoteTotals((q.quote_items ?? []).map((i) => ({ ...i, qty: Number(i.qty), unit_price: Number(i.unit_price) })), q.payment_terms);
                  return (
                    <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <Link href={`/quotes/${q.id}`} className="font-medium hover:text-flame-1">{q.title}</Link>
                        <p className="text-xs text-ink-2">{q.number} · {formatDate(q.quote_date)}</p>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <span>
                          {formatPeso(t.oneTime)}
                          {t.monthly > 0 && <span className="block text-xs text-ink-2">+ {formatPeso(t.monthly)}/mo</span>}
                        </span>
                        <Badge tone={q.status}>{quoteStatusLabel(q.status)}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <Empty>No quotes yet.</Empty>}
          </Card>
        </div>
      </div>
    </>
  );
}
