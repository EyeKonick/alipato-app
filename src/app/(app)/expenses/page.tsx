import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, ButtonLink, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { addDays, todayISO } from "@/lib/dates";
import { formatDate, formatPeso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { renewSubscription } from "./actions";
import { CATEGORY_LABELS } from "@/lib/types";

export const metadata = { title: "Expenses & Subscriptions" };
export const instant = false;

type ClientRef = { id: string; company_name: string } | null;
type Person = { full_name: string; email: string } | null;
const person = (p: Person) => (p ? p.full_name || p.email.split("@")[0] : "—");

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const sp = await searchParams;
  const tab = sp.tab === "subscriptions" ? "subscriptions" : "expenses";
  const supabase = await createClient();
  const today = todayISO();
  const monthStart = `${today.slice(0, 7)}-01`;
  const yearStart = `${today.slice(0, 4)}-01-01`;

  const [month, year, subs] = await Promise.all([
    supabase.from("expenses").select("amount").gte("spent_on", monthStart),
    supabase.from("expenses").select("amount").gte("spent_on", yearStart),
    supabase.from("subscriptions")
      .select("id, name, vendor, category, amount, cycle, next_renewal, auto_renew, active, client:clients(id, company_name), payer:profiles(full_name, email)")
      .order("active", { ascending: false }).order("next_renewal"),
  ]);
  const sum = (r: { amount: number | string }[] | null) => (r ?? []).reduce((t, x) => t + Number(x.amount), 0);
  const activeSubs = (subs.data ?? []).filter((s) => s.active);
  const yearlyRun = activeSubs.reduce((t, s) => t + Number(s.amount) * (s.cycle === "monthly" ? 12 : 1), 0);
  const in30 = addDays(today, 30);
  const soon = activeSubs.filter((s) => s.next_renewal <= in30);

  return (
    <>
      <PageHeader
        title="Expenses & Subscriptions"
        subtitle="What Alipato spends: tools, ads, domains and hosting."
        action={
          <div className="flex gap-2">
            <ButtonLink variant="ghost" href="/expenses/subscriptions/new"><Plus className="h-4 w-4" /> Subscription</ButtonLink>
            <ButtonLink href="/expenses/new"><Plus className="h-4 w-4" /> Expense</ButtonLink>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Spent this month" value={formatPeso(sum(month.data))} />
        <Stat label="Spent this year" value={formatPeso(sum(year.data))} />
        <Stat label="Subscriptions per year" value={formatPeso(yearlyRun)} hint={`${activeSubs.length} active`} />
        <Stat label="Renewing in 30 days" value={String(soon.length)} hint={soon.length ? formatPeso(sum(soon)) : "Nothing due"} accent={soon.length > 0} />
      </div>

      <div className="mb-4 mt-8 flex gap-1 border-b border-line">
        {([["expenses", "Expenses"], ["subscriptions", "Domains & subscriptions"]] as const).map(([v, label]) => (
          <Link key={v} href={v === "expenses" ? "/expenses" : "/expenses?tab=subscriptions"}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === v ? "border-flame-1 font-medium text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </div>

      {tab === "expenses" ? <ExpenseList /> : (
        <Card className="overflow-x-auto p-0">
          {subs.data?.length ? (
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
                <tr><th className="px-5 py-3 font-medium">Subscription</th><th className="px-5 py-3 font-medium">For</th>
                  <th className="px-5 py-3 text-right font-medium">Cost</th><th className="px-5 py-3 font-medium">Next renewal</th>
                  <th className="px-5 py-3 font-medium">Paid by</th><th className="px-5 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subs.data.map((s) => {
                  const c = s.client as unknown as ClientRef;
                  const due = s.active && s.next_renewal <= in30;
                  const late = s.active && s.next_renewal < today;
                  return (
                    <tr key={s.id} className={s.active ? "" : "text-ink-2"}>
                      <td className="px-5 py-3">
                        <Link href={`/expenses/subscriptions/${s.id}`} className="font-medium hover:text-flame-1">{s.name}</Link>
                        <p className="text-xs text-ink-2">{[CATEGORY_LABELS[s.category], s.vendor].filter(Boolean).join(" · ")}{!s.active && " · inactive"}</p>
                      </td>
                      <td className="px-5 py-3">{c?.company_name ?? "Alipato"}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{formatPeso(Number(s.amount))}<span className="text-ink-2">/{s.cycle === "monthly" ? "mo" : "yr"}</span></td>
                      <td className="px-5 py-3">
                        {formatDate(s.next_renewal)}
                        {late ? <span className="ml-2"><Badge tone="cancelled">passed</Badge></span> : due && <span className="ml-2"><Badge tone="sent">soon</Badge></span>}
                      </td>
                      <td className="px-5 py-3 text-ink-2">{person(s.payer as unknown as Person)}</td>
                      <td className="px-5 py-3 text-right">
                        {s.active && (
                          <form action={renewSubscription.bind(null, s.id)}>
                            <button className="rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-surface-2" title="Logs the cost as an expense and moves the renewal date forward">
                              Mark renewed
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <Empty>No domains or subscriptions yet.</Empty>}
        </Card>
      )}
    </>
  );
}

async function ExpenseList() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("expenses")
    .select("id, description, category, amount, spent_on, client:clients(id, company_name), payer:profiles(full_name, email)")
    .order("spent_on", { ascending: false })
    .limit(200);
  return (
    <Card className="overflow-x-auto p-0">
      {data?.length ? (
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
            <tr><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Expense</th>
              <th className="px-5 py-3 font-medium">For</th><th className="px-5 py-3 font-medium">Paid by</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((e) => {
              const c = e.client as unknown as ClientRef;
              return (
                <tr key={e.id} className="hover:bg-surface-2/60">
                  <td className="px-5 py-3 text-ink-2">{formatDate(e.spent_on)}</td>
                  <td className="px-5 py-3">
                    <Link href={`/expenses/${e.id}`} className="font-medium hover:text-flame-1">{e.description}</Link>
                    <p className="text-xs text-ink-2">{CATEGORY_LABELS[e.category]}</p>
                  </td>
                  <td className="px-5 py-3">{c?.company_name ?? "Alipato"}</td>
                  <td className="px-5 py-3 text-ink-2">{person(e.payer as unknown as Person)}</td>
                  <td className="px-5 py-3 text-right font-medium tabular-nums">{formatPeso(Number(e.amount))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <Empty>No expenses recorded yet.</Empty>}
    </Card>
  );
}
