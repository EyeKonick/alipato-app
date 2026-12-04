import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { FileDown } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { LineChart } from "@/components/charts/line-chart";
import { CopyButton } from "@/components/copy-button";
import { ConfirmButton } from "@/components/form";
import { Card, PageHeader, Stat } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { RANGES, resolveRange, scriptUrl, siteStats, snippet } from "@/lib/server/analytics";
import { createClient } from "@/lib/supabase/server";
import { deleteSite } from "../actions";
import { SiteForm } from "../site-form";

export const instant = false;

function change(now: number, before: number) {
  if (!before) return now ? "new this period" : "no change";
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct > 0 ? "▲" : pct < 0 ? "▼" : ""} ${Math.abs(pct)}% vs previous`;
}

const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function SitePage({ params, searchParams }: PageProps<"/analytics/[id]">) {
  const { id } = await params;
  const { range: r, setup } = await searchParams;
  await io();
  const today = todayISO();
  const range = RANGES.some((x) => x.value === r) ? (r as string) : "30d";
  const { from, to, prevFrom, prevTo } = resolveRange(range, today);

  const supabase = await createClient();
  const { data: site } = await supabase
    .from("sites")
    .select("id, site_key, domain, alt_domains, created_at, project:projects(id, name, client:clients(id, company_name))")
    .eq("id", id)
    .maybeSingle();
  if (!site) notFound();
  const [st, prev, src] = await Promise.all([siteStats(id, from, to), siteStats(id, prevFrom, prevTo), scriptUrl()]);
  const p = site.project as unknown as { id: string; name: string; client: { id: string; company_name: string } | null } | null;
  const code = snippet(src, site.site_key);
  const lastMonth = resolveRange("last", today).from.slice(0, 7);
  const rate = st.visitors ? `${((st.actions / st.visitors) * 100).toFixed(1)}%` : "—";

  const setupCard = (
    <Card title={setup ? "Step 2: paste this into the site" : "Tracking code"}>
      <p className="mb-3 text-sm text-ink-2">
        Put it just before <code>&lt;/head&gt;</code> on every page (in Next.js: the root layout). Visits start showing within a minute.
      </p>
      <pre className="overflow-x-auto rounded-lg bg-sidebar p-3 text-xs leading-relaxed text-white"><code>{code}</code></pre>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CopyButton text={code} label="Copy code" />
        <span className="text-xs text-ink-2">
          Counts calls, email, Messenger, WhatsApp, Viber, directions and form sends automatically. Add <code>data-track=&quot;name&quot;</code> to any other button.
        </span>
      </div>
    </Card>
  );

  return (
    <>
      <PageHeader
        title={p?.client?.company_name ?? site.domain}
        subtitle={`${site.domain}${p ? ` · ${p.name}` : ""}`}
        action={
          <form action={`/analytics/${id}/report`} target="_blank" className="flex items-center gap-2">
            <label className="sr-only" htmlFor="report-month">Report month</label>
            <input id="report-month" type="month" name="month" defaultValue={lastMonth} max={today.slice(0, 7)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm" />
            <button className="flame-bg inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm">
              <FileDown className="h-4 w-4" /> Monthly report
            </button>
          </form>
        }
      />
      {setup && <div className="mb-4">{setupCard}</div>}
      <div className="mb-4 flex flex-wrap gap-2">
        {RANGES.map((x) => (
          <Link key={x.value} href={`/analytics/${id}?range=${x.value}`}
            className={`rounded-full px-3 py-1 text-xs ${range === x.value ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {x.label}
          </Link>
        ))}
        <span className="ml-auto self-center text-xs text-ink-2">{formatDate(from)} – {formatDate(to)}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Visitors" value={st.visitors.toLocaleString("en-PH")} hint={change(st.visitors, prev.visitors)} />
        <Stat label="Page views" value={st.pageviews.toLocaleString("en-PH")} hint={change(st.pageviews, prev.pageviews)} />
        <Stat label="Inquiries" value={st.actions.toLocaleString("en-PH")} hint={change(st.actions, prev.actions)} accent />
        <Stat label="Inquiry rate" value={rate} hint="inquiries per visitor" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Visitors per day" className="lg:col-span-2">
          <LineChart unit="count" name="Visitors" color="var(--series-1)" labels={st.daily.map((d) => shortDay(d.day))} values={st.daily.map((d) => d.visitors)} />
        </Card>
        <Card title="Inquiries by type">
          <BarList unit="count" color="var(--flame-1)" rows={st.labels} empty="No calls, chats or form sends yet." />
        </Card>
        <Card title="Top pages"><BarList unit="count" color="var(--series-1)" rows={st.pages} empty="No visits yet." /></Card>
        <Card title="Where visitors came from"><BarList unit="count" color="var(--series-1)" rows={st.referrers} empty="No visits yet." /></Card>
        <Card title="Devices and countries">
          <BarList unit="count" color="var(--series-1)" rows={st.devices} empty="No visits yet." />
          {st.countries.length > 0 && <div className="mt-5 border-t border-line pt-4"><BarList unit="count" color="var(--series-1)" rows={st.countries} /></div>}
        </Card>
      </div>
      <details className="mt-4 rounded-xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold">Daily numbers (table)</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="py-2 font-medium">Day</th><th className="py-2 text-right font-medium">Visitors</th><th className="py-2 text-right font-medium">Page views</th><th className="py-2 text-right font-medium">Inquiries</th></tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {[...st.daily].reverse().map((d) => (
                <tr key={d.day}><td className="py-1.5">{formatDate(d.day)}</td><td className="py-1.5 text-right">{d.visitors}</td><td className="py-1.5 text-right">{d.pageviews}</td><td className="py-1.5 text-right">{d.actions}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {!setup && setupCard}
        <Card title="Addresses counted">
          <SiteForm site={{ id: site.id, domain: site.domain, alt_domains: site.alt_domains ?? [] }} />
          {p && <p className="mt-4 text-xs text-ink-2">Project: <Link href={`/projects/${p.id}`} className="text-flame-1 hover:underline">{p.name}</Link></p>}
        </Card>
      </div>
      <form action={deleteSite.bind(null, id)} className="mt-4">
        <ConfirmButton message="Stop tracking this site and delete all its visit data? This cannot be undone.">Stop tracking and delete data</ConfirmButton>
      </form>
    </>
  );
}
