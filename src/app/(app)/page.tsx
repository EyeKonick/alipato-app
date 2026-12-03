import Link from "next/link";
import { Card, Empty, PageHeader, Stat } from "@/components/ui";
import { formatDate, formatPeso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard" };

const sum = (rows: { amount: number | string }[] | null) =>
  (rows ?? []).reduce((t, r) => t + Number(r.amount), 0);

function monthRange(d = new Date()) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const iso = (x: Date) => x.toLocaleDateString("en-CA");
  const in30 = new Date(d.getTime() + 30 * 864e5);
  return { start: iso(start), end: iso(end), today: iso(d), in30: iso(in30) };
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { start, end, today, in30 } = monthRange();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [payments, expenses, retainers, overdue, renewals, tasks, clients] = await Promise.all([
    supabase.from("payments").select("amount").gte("paid_on", start).lt("paid_on", end),
    supabase.from("expenses").select("amount").gte("spent_on", start).lt("spent_on", end),
    supabase.from("retainers").select("amount").eq("active", true),
    supabase.from("invoices").select("id, description, amount, due_date, clients(company_name)")
      .in("status", ["due", "overdue"]).lt("due_date", today).order("due_date"),
    supabase.from("subscriptions").select("id, name, vendor, amount, next_renewal")
      .eq("active", true).lte("next_renewal", in30).order("next_renewal"),
    supabase.from("tasks").select("id, title, due_date, priority")
      .eq("assignee_id", user!.id).neq("status", "done").order("due_date", { nullsFirst: false }).limit(6),
    supabase.from("clients").select("stage"),
  ]);

  const income = sum(payments.data);
  const spent = sum(expenses.data);
  const mrr = sum(retainers.data);
  const stages = (clients.data ?? []).reduce<Record<string, number>>((m, c) => {
    m[c.stage] = (m[c.stage] ?? 0) + 1;
    return m;
  }, {});
  const monthName = new Date().toLocaleDateString("en-PH", { month: "long", year: "numeric" });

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
        <Card title="Overdue payments" className="lg:col-span-2">
          {overdue.data?.length ? (
            <ul className="divide-y divide-line text-sm">
              {overdue.data.map((i) => (
                <li key={i.id} className="flex items-center justify-between py-2.5">
                  <span>
                    <span className="font-medium">{(i.clients as unknown as { company_name: string } | null)?.company_name}</span>
                    <span className="text-ink-2"> · {i.description}</span>
                  </span>
                  <span className="text-right">
                    <span className="font-medium">{formatPeso(Number(i.amount))}</span>
                    <span className="block text-xs text-bad">due {formatDate(i.due_date)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing overdue. Nice.</Empty>
          )}
        </Card>

        <Card title="Pipeline">
          <ul className="space-y-2 text-sm">
            {[
              ["lead", "Leads"], ["demo", "Demo built"], ["quoted", "Quoted"], ["agreed", "Agreed"],
              ["in_development", "In development"], ["live", "Live"],
            ].map(([k, label]) => (
              <li key={k} className="flex justify-between">
                <span className="text-ink-2">{label}</span>
                <span className="font-medium">{stages[k] ?? 0}</span>
              </li>
            ))}
          </ul>
          <Link href="/clients" className="mt-4 inline-block text-sm text-flame-1">Open clients →</Link>
        </Card>

        <Card title="Renewals in the next 30 days" className="lg:col-span-2">
          {renewals.data?.length ? (
            <ul className="divide-y divide-line text-sm">
              {renewals.data.map((s) => (
                <li key={s.id} className="flex justify-between py-2.5">
                  <span>{s.name} <span className="text-ink-2">· {s.vendor}</span></span>
                  <span>{formatPeso(Number(s.amount))} · {formatDate(s.next_renewal)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No domains or subscriptions renewing soon.</Empty>
          )}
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
          ) : (
            <Empty>No open tasks assigned to you.</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
