import Link from "next/link";
import { ColumnChart } from "@/components/charts/column-chart";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { addDays, todayISO } from "@/lib/dates";
import { formatDate, formatPeso } from "@/lib/format";
import { syncBilling } from "@/lib/server/billing";
import { MONTHS } from "@/lib/server/reports";
import { createClient } from "@/lib/supabase/server";
import { STAGES } from "@/lib/types";

export const metadata = { title: "Dashboard" };
export const instant = false;

type ClientRef = { id: string; company_name: string } | null;
const n = (v: unknown) => Number(v) || 0;
const sum = (rows: { amount: number | string }[] | null) => (rows ?? []).reduce((t, r) => t + n(r.amount), 0);

/** The last six calendar months as YYYY-MM keys, oldest first. */
function lastSixMonths(today: string) {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: 6 }, (_, k) => {
    const d = new Date(Date.UTC(y, m - 5 + k, 1));
    return { key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()] };
  });
}

export default async function Dashboard() {
  const supabase = await createClient();
  await syncBilling(supabase);
  const today = todayISO();
  const monthKey = today.slice(0, 7);
  const months = lastSixMonths(today);
  const sixStart = `${months[0].key}-01`;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [payments, expenses, retainers, open, renewals, tasks, clients, recent] = await Promise.all([
    supabase.from("payments").select("amount, paid_on").gte("paid_on", sixStart),
    supabase.from("expenses").select("amount, spent_on").gte("spent_on", sixStart),
    supabase.from("retainers").select("amount").eq("active", true),
    supabase.from("invoices").select("id, description, amount, due_date, status, client:clients(id, company_name), payments(amount)")
      .in("status", ["due", "overdue"]).lte("due_date", addDays(today, 14)).order("due_date"),
    supabase.from("subscriptions").select("id, name, vendor, amount, next_renewal")
      .eq("active", true).lte("next_renewal", addDays(today, 30)).order("next_renewal"),
    supabase.from("tasks").select("id, title, due_date, priority")
      .eq("assignee_id", user!.id).neq("status", "done").order("due_date", { nullsFirst: false }).limit(6),
    supabase.from("clients").select("stage"),
    supabase.from("payments").select("id, amount, paid_on, client:clients(company_name), invoice:invoices(description), notes")
      .order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(5),
  ]);

  const inMonth = <T extends Record<string, unknown>>(rows: T[] | null, field: keyof T, key: string) =>
    (rows ?? []).filter((r) => String(r[field]).startsWith(key));
  const income = sum(inMonth(payments.data, "paid_on", monthKey));
  const spent = sum(inMonth(expenses.data, "spent_on", monthKey));
  const mrr = sum(retainers.data);
  const stages = (clients.data ?? []).reduce<Record<string, number>>((m, c) => ((m[c.stage] = (m[c.stage] ?? 0) + 1), m), {});
  const balance = (i: { amount: number; payments: { amount: number }[] | null }) =>
    Math.max(0, n(i.amount) - (i.payments ?? []).reduce((t, p) => t + n(p.amount), 0));
  const overdue = (open.data ?? []).filter((i) => i.status === "overdue" || i.due_date < today);
  const upcoming = (open.data ?? []).filter((i) => i.status === "due" && i.due_date >= today);
  const monthName = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-PH", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageHeader title="Dashboard" subtitle={monthName} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Income this month" value={formatPeso(income)} />
        <Stat label="Expenses this month" value={formatPeso(spent)} />
        <Stat label="Profit this month" value={formatPeso(income - spent)} accent />
        <Stat label="Monthly retainers (MRR)" value={formatPeso(mrr)} hint={`${retainers.data?.length ?? 0} active`} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card title="Last 6 months" className="lg:col-span-2">
          <ColumnChart
            height={200}
            labels={months.map((m) => m.label)}
            series={[
              { name: "Income", color: "var(--series-1)", values: months.map((m) => sum(inMonth(payments.data, "paid_on", m.key))) },
              { name: "Expenses", color: "var(--series-2)", values: months.map((m) => sum(inMonth(expenses.data, "spent_on", m.key))) },
            ]}
          />
          <Link href="/reports" className="m-arrow-link mt-2 inline-block text-sm text-flame-1 hover:text-ink">Full report <span aria-hidden>→</span></Link>
        </Card>

        <Card title="Pipeline">
          <ul className="space-y-2 text-sm">
            {STAGES.filter((s) => !["paused", "cancelled"].includes(s.value)).map((s) => (
              <li key={s.value}>
                <Link href={`/clients?stage=${s.value}`} className="flex justify-between hover:text-flame-1">
                  <span className="text-ink-2">{s.label}</span>
                  <span className="font-medium tabular-nums">{stages[s.value] ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Payments to chase" className="lg:col-span-2">
          {overdue.length || upcoming.length ? (
            <ul className="divide-y divide-line text-sm">
              {[...overdue, ...upcoming].map((i) => {
                const c = i.client as unknown as ClientRef;
                const late = overdue.includes(i);
                return (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                    <Link href={`/billing/invoices/${i.id}`} className="min-w-0 hover:text-flame-1">
                      <span className="font-medium">{c?.company_name}</span>
                      <span className="text-ink-2"> · {i.description}</span>
                    </Link>
                    <span className="shrink-0 text-right">
                      <span className="font-medium tabular-nums">{formatPeso(balance(i as never))}</span>
                      <span className={`block text-xs ${late ? "text-bad" : "text-ink-2"}`}>
                        {i.status === "overdue" ? "overdue · " : late ? "past due · " : "due "}{formatDate(i.due_date)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>Nothing due in the next two weeks.</Empty>}
        </Card>

        <Card title="Recent payments">
          {recent.data?.length ? (
            <ul className="space-y-2.5 text-sm">
              {recent.data.map((p) => {
                const c = p.client as unknown as { company_name: string } | null;
                const inv = p.invoice as unknown as { description: string } | null;
                return (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate">{c?.company_name ?? inv?.description ?? p.notes ?? "Income"}</span>
                      <span className="text-xs text-ink-2">{formatDate(p.paid_on)}</span>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">{formatPeso(n(p.amount))}</span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>No payments yet.</Empty>}
        </Card>

        <Card title="Renewals in the next 30 days" className="lg:col-span-2">
          {renewals.data?.length ? (
            <ul className="divide-y divide-line text-sm">
              {renewals.data.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5">
                  <Link href={`/expenses/subscriptions/${s.id}`} className="hover:text-flame-1">
                    {s.name} {s.vendor && <span className="text-ink-2">· {s.vendor}</span>}
                  </Link>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums">{formatPeso(n(s.amount))}</span>
                    {s.next_renewal < today ? <Badge tone="cancelled">passed</Badge> : <span className="text-ink-2">{formatDate(s.next_renewal)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : <Empty>No domains or subscriptions renewing soon.</Empty>}
        </Card>

        <Card title="My open tasks">
          {tasks.data?.length ? (
            <ul className="space-y-2 text-sm">
              {tasks.data.map((t) => (
                <li key={t.id} className="flex justify-between gap-2">
                  <span className="truncate">{t.title}</span>
                  {t.due_date && <span className="shrink-0 text-ink-2">{formatDate(t.due_date)}</span>}
                </li>
              ))}
            </ul>
          ) : <Empty>No open tasks assigned to you.</Empty>}
        </Card>
      </div>
    </>
  );
}
