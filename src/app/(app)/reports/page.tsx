import Link from "next/link";
import { Download } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { LineChart } from "@/components/charts/line-chart";
import { Card, PageHeader, Stat } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { formatPeso } from "@/lib/format";
import { reportYears, yearReport } from "@/lib/server/reports";
import { CATEGORY_LABELS } from "@/lib/types";

export const metadata = { title: "Reports" };
export const instant = false;

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const sp = await searchParams;
  const current = Number(todayISO().slice(0, 4));
  const years = await reportYears(current);
  const year = years.includes(Number(sp.year)) ? Number(sp.year) : current;
  const r = await yearReport(year);
  const labels = r.months.map((m) => m.month);
  const elapsed = r.months.filter((m) => !m.future);
  const avgProfit = elapsed.length ? r.totals.profit / elapsed.length : 0;
  const mrrNow = elapsed.at(-1)?.mrr ?? 0;
  const margin = r.totals.income > 0 ? Math.round((r.totals.profit / r.totals.income) * 100) : null;

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Money in, money out and what's left, month by month."
        action={
          <div className="flex flex-wrap gap-2">
            {(["monthly", "clients", "payments", "expenses"] as const).map((k) => (
              <a key={k} href={`/reports/export?year=${year}&kind=${k}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm hover:bg-surface-2">
                <Download className="h-4 w-4" /> {k[0].toUpperCase() + k.slice(1)} CSV
              </a>
            ))}
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {years.map((y) => (
          <Link key={y} href={y === current ? "/reports" : `/reports?year=${y}`}
            className={`rounded-full px-3 py-1 text-xs ${y === year ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {y}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={`Income ${year}`} value={formatPeso(r.totals.income)} />
        <Stat label={`Expenses ${year}`} value={formatPeso(r.totals.expenses)} />
        <Stat label={`Profit ${year}`} value={formatPeso(r.totals.profit)} hint={margin !== null ? `${margin}% of income kept` : undefined} accent />
        <Stat label="Monthly retainers now" value={formatPeso(mrrNow)} hint={`Avg profit ${formatPeso(Math.round(avgProfit))}/month`} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card title="Income vs expenses" className="xl:col-span-2">
          <ColumnChart
            labels={labels}
            series={[
              { name: "Income", color: "var(--series-1)", values: r.months.map((m) => m.income) },
              { name: "Expenses", color: "var(--series-2)", values: r.months.map((m) => m.expenses) },
            ]}
          />
        </Card>
        <Card title="Monthly retainer income (MRR)">
          <LineChart labels={labels} values={r.months.map((m) => m.mrr)} color="var(--series-1)" name="Retainers per month" />
        </Card>
      </div>

      <Card title="Month by month" className="mt-4 overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
            <tr><th className="px-5 py-3 font-medium">Month</th><th className="px-5 py-3 text-right font-medium">Income</th>
              <th className="px-5 py-3 text-right font-medium">Expenses</th><th className="px-5 py-3 text-right font-medium">Profit</th>
              <th className="px-5 py-3 text-right font-medium">Retainers</th></tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {r.months.map((m) => (
              <tr key={m.key} className={m.future ? "text-ink-2/60" : ""}>
                <td className="px-5 py-2.5">{m.month} {year}</td>
                <td className="px-5 py-2.5 text-right">{formatPeso(m.income)}</td>
                <td className="px-5 py-2.5 text-right">{formatPeso(m.expenses)}</td>
                <td className={`px-5 py-2.5 text-right font-medium ${m.profit < 0 ? "text-bad" : ""}`}>{formatPeso(m.profit)}</td>
                <td className="px-5 py-2.5 text-right">{m.mrr === null ? "—" : formatPeso(m.mrr)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-line font-semibold tabular-nums">
            <tr>
              <td className="px-5 py-3">Total</td>
              <td className="px-5 py-3 text-right">{formatPeso(r.totals.income)}</td>
              <td className="px-5 py-3 text-right">{formatPeso(r.totals.expenses)}</td>
              <td className={`px-5 py-3 text-right ${r.totals.profit < 0 ? "text-bad" : ""}`}>{formatPeso(r.totals.profit)}</td>
              <td className="px-5 py-3"></td>
            </tr>
          </tfoot>
        </table>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Income by client">
          <BarList color="var(--series-1)" rows={r.clients.filter((c) => c.collected > 0).slice(0, 10).map((c) => ({ label: c.name, value: c.collected }))} empty="No payments this year." />
        </Card>
        <Card title="Expenses by category">
          <BarList color="var(--series-2)" rows={r.categories.map((c) => ({ label: CATEGORY_LABELS[c.category] ?? c.category, value: c.amount }))} empty="No expenses this year." />
        </Card>
      </div>

      <Card title="Profit by client" className="mt-4 overflow-x-auto p-0">
        {r.clients.length ? (
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3 font-medium">Client</th><th className="px-5 py-3 text-right font-medium">Invoiced</th>
                <th className="px-5 py-3 text-right font-medium">Collected</th><th className="px-5 py-3 text-right font-medium">Costs</th>
                <th className="px-5 py-3 text-right font-medium">Profit</th><th className="px-5 py-3 text-right font-medium">Still owed</th></tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {r.clients.map((c) => (
                <tr key={c.id ?? "none"}>
                  <td className="px-5 py-2.5">{c.id ? <Link href={`/clients/${c.id}`} className="hover:text-flame-1">{c.name}</Link> : <span className="text-ink-2">{c.name}</span>}</td>
                  <td className="px-5 py-2.5 text-right">{formatPeso(c.billed)}</td>
                  <td className="px-5 py-2.5 text-right">{formatPeso(c.collected)}</td>
                  <td className="px-5 py-2.5 text-right">{formatPeso(c.expenses)}</td>
                  <td className={`px-5 py-2.5 text-right font-medium ${c.profit < 0 ? "text-bad" : ""}`}>{formatPeso(c.profit)}</td>
                  <td className="px-5 py-2.5 text-right">{c.outstanding ? formatPeso(c.outstanding) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="py-6 text-center text-sm text-ink-2">No client money recorded for {year}.</p>}
      </Card>
      <p className="mt-3 text-xs text-ink-2">Income counts payments on the day received. Costs are expenses linked to that client; Alipato-wide costs sit under &ldquo;No client / other&rdquo;.</p>
    </>
  );
}
