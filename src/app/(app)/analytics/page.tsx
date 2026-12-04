import Link from "next/link";
import { io } from "next/cache";
import { Plus } from "lucide-react";
import { ButtonLink, Empty, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { resolveRange, siteStats } from "@/lib/server/analytics";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Site Analytics" };
export const instant = false;

export default async function AnalyticsPage() {
  await io();
  const { from, to } = resolveRange("30d", todayISO());
  const supabase = await createClient();
  const { data: sites } = await supabase
    .from("sites")
    .select("id, domain, project:projects(id, name, client:clients(company_name))")
    .order("created_at");
  const stats = await Promise.all((sites ?? []).map((s) => siteStats(s.id, from, to)));

  return (
    <>
      <PageHeader
        title="Site Analytics"
        subtitle="Visits and inquiries on the client sites you run. Last 30 days."
        action={<ButtonLink href="/analytics/new"><Plus className="h-4 w-4" /> Track a site</ButtonLink>}
      />
      {sites?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sites.map((s, i) => {
            const p = s.project as unknown as { id: string; name: string; client: { company_name: string } | null } | null;
            const st = stats[i];
            const max = Math.max(1, ...st.daily.map((d) => d.visitors));
            return (
              <Link key={s.id} href={`/analytics/${s.id}`} className="m-lift block rounded-xl border border-line bg-surface p-5">
                <p className="font-semibold">{p?.client?.company_name ?? s.domain}</p>
                <p className="truncate text-sm text-ink-2">{s.domain}</p>
                <div aria-hidden className="mt-4 flex h-10 items-end gap-[2px]">
                  {st.daily.map((d) => (
                    <span key={d.day} className="flex-1 rounded-t-[2px]" style={{ height: `${Math.max(4, (d.visitors / max) * 100)}%`, background: d.visitors ? "var(--series-1)" : "var(--line)" }} />
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-xs text-ink-2">Visitors</dt><dd className="font-semibold tabular-nums">{st.visitors.toLocaleString("en-PH")}</dd></div>
                  <div><dt className="text-xs text-ink-2">Page views</dt><dd className="font-semibold tabular-nums">{st.pageviews.toLocaleString("en-PH")}</dd></div>
                  <div><dt className="text-xs text-ink-2">Inquiries</dt><dd className="font-semibold tabular-nums">{st.actions.toLocaleString("en-PH")}</dd></div>
                </dl>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface p-5">
          <Empty>No sites tracked yet. Pick a live project, get its one-line code, and paste it into the site.</Empty>
        </div>
      )}
    </>
  );
}
