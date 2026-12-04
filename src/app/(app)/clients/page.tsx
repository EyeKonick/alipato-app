import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, ButtonLink, Card, Empty, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { STAGES, stageLabel } from "@/lib/types";

export const metadata = { title: "Clients" };
export const instant = false;

type Row = {
  id: string; company_name: string; industry: string | null; contact_name: string | null;
  stage: string; updated_at: string; projects: { count: number }[];
};

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const sp = await searchParams;
  const stage = typeof sp.stage === "string" ? sp.stage : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const view = sp.view === "board" ? "board" : "table";

  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select("id, company_name, industry, contact_name, stage, updated_at, projects(count)")
    .order("updated_at", { ascending: false });
  if (stage && view === "table") query = query.eq("stage", stage);
  if (q) query = query.or(`company_name.ilike.%${q.replace(/[%,()]/g, "")}%,contact_name.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  const link = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(stage && { stage }), ...(q && { q }), ...(view === "board" && { view }), ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/clients${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle="Every business you've reached out to, from first message to live site."
        action={<ButtonLink href="/clients/new"><Plus className="h-4 w-4" /> Add client</ButtonLink>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form className="mr-2">
          {stage && <input type="hidden" name="stage" value={stage} />}
          {view === "board" && <input type="hidden" name="view" value="board" />}
          <input name="q" defaultValue={q} placeholder="Search name or contact…"
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm outline-none focus:border-flame-1" />
        </form>
        {view === "table" && (
          <>
            <FilterPill href={link({ stage: "" })} active={!stage}>All</FilterPill>
            {STAGES.map((s) => (
              <FilterPill key={s.value} href={link({ stage: s.value })} active={stage === s.value}>{s.label}</FilterPill>
            ))}
          </>
        )}
        <div className="ml-auto flex rounded-lg border border-line bg-surface p-0.5 text-sm">
          <Link href={link({ view: "" })} className={`rounded-md px-3 py-1 ${view === "table" ? "bg-surface-2 font-medium" : "text-ink-2"}`}>Table</Link>
          <Link href={link({ view: "board", stage: "" })} className={`rounded-md px-3 py-1 ${view === "board" ? "bg-surface-2 font-medium" : "text-ink-2"}`}>Board</Link>
        </div>
      </div>

      {view === "board" ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.filter((s) => s.value !== "cancelled").map((s) => {
            const col = rows.filter((r) => r.stage === s.value);
            return (
              <div key={s.value} className="w-64 shrink-0 rounded-xl bg-surface-2 p-3">
                <p className="mb-2 flex justify-between px-1 text-xs font-medium uppercase tracking-wider text-ink-2">
                  {s.label}<span>{col.length}</span>
                </p>
                <div className="space-y-2">
                  {col.map((r) => (
                    <Link key={r.id} href={`/clients/${r.id}`} className="m-lift block rounded-lg border border-line bg-surface p-3 text-sm">
                      <p className="font-medium">{r.company_name}</p>
                      {r.contact_name && <p className="text-xs text-ink-2">{r.contact_name}</p>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto p-0">
          {rows.length ? (
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
                <tr><th className="px-5 py-3 font-medium">Company</th><th className="px-5 py-3 font-medium">Contact</th>
                  <th className="px-5 py-3 font-medium">Stage</th><th className="px-5 py-3 font-medium">Projects</th>
                  <th className="px-5 py-3 font-medium">Updated</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/60">
                    <td className="px-5 py-3">
                      <Link href={`/clients/${r.id}`} className="font-medium hover:text-flame-1">{r.company_name}</Link>
                      {r.industry && <p className="text-xs text-ink-2">{r.industry}</p>}
                    </td>
                    <td className="px-5 py-3 text-ink-2">{r.contact_name ?? "—"}</td>
                    <td className="px-5 py-3"><Badge tone={r.stage}>{stageLabel(r.stage)}</Badge></td>
                    <td className="px-5 py-3">{r.projects?.[0]?.count ?? 0}</td>
                    <td className="px-5 py-3 text-ink-2">{new Date(r.updated_at).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>{q || stage ? "No clients match." : "No clients yet. Add the first business you're talking to."}</Empty>
          )}
        </Card>
      )}
    </>
  );
}

function FilterPill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`rounded-full px-3 py-1 text-xs ${active ? "bg-ink text-white" : "bg-surface text-ink-2 border border-line hover:text-ink"}`}>
      {children}
    </Link>
  );
}
