import { todayISO } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type MonthRow = { month: string; key: string; income: number; expenses: number; profit: number; mrr: number | null; future: boolean };
export type ClientRow = { id: string | null; name: string; billed: number; collected: number; expenses: number; profit: number; outstanding: number };
export type CategoryRow = { category: string; amount: number };

const n = (v: unknown) => Number(v) || 0;
const lastDay = (y: number, m0: number) => new Date(Date.UTC(y, m0 + 1, 0)).toISOString().slice(0, 10);

/** Everything the Reports page and its CSV exports need for one calendar year. */
export async function yearReport(year: number) {
  const supabase = await createClient();
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [payments, expenses, retainers, invoices, clients] = await Promise.all([
    supabase.from("payments").select("amount, paid_on, client_id").gte("paid_on", from).lte("paid_on", to),
    supabase.from("expenses").select("amount, spent_on, category, client_id").gte("spent_on", from).lte("spent_on", to),
    supabase.from("retainers").select("amount, start_date, end_date, active"),
    supabase.from("invoices").select("amount, issue_date, status, client_id, payments(amount)").gte("issue_date", from).lte("issue_date", to).neq("status", "void"),
    supabase.from("clients").select("id, company_name"),
  ]);

  const thisMonth = todayISO().slice(0, 7);
  const months: MonthRow[] = MONTHS.map((month, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`;
    const start = `${key}-01`;
    const end = lastDay(year, i);
    const income = (payments.data ?? []).filter((p) => p.paid_on.startsWith(key)).reduce((t, p) => t + n(p.amount), 0);
    const spent = (expenses.data ?? []).filter((e) => e.spent_on.startsWith(key)).reduce((t, e) => t + n(e.amount), 0);
    // Retainers running at any point in the month (paused ones count until their end date).
    const future = key > thisMonth;
    const mrr = future
      ? null
      : (retainers.data ?? [])
          .filter((r) => r.start_date <= end && (!r.end_date || r.end_date >= start))
          .reduce((t, r) => t + n(r.amount), 0);
    return { month, key, income, expenses: spent, profit: income - spent, mrr, future };
  });

  const names = new Map((clients.data ?? []).map((c) => [c.id, c.company_name]));
  const byClient = new Map<string, ClientRow>();
  const row = (id: string | null) => {
    const k = id ?? "none";
    if (!byClient.has(k)) {
      byClient.set(k, { id, name: id ? names.get(id) ?? "Deleted client" : "No client / other", billed: 0, collected: 0, expenses: 0, profit: 0, outstanding: 0 });
    }
    return byClient.get(k)!;
  };
  for (const p of payments.data ?? []) row(p.client_id).collected += n(p.amount);
  for (const e of expenses.data ?? []) row(e.client_id).expenses += n(e.amount);
  for (const i of invoices.data ?? []) {
    const r = row(i.client_id);
    r.billed += n(i.amount);
    if (i.status === "due" || i.status === "overdue") {
      const paid = ((i.payments ?? []) as { amount: number }[]).reduce((t, p) => t + n(p.amount), 0);
      r.outstanding += Math.max(0, n(i.amount) - paid);
    }
  }
  const clientRows = [...byClient.values()]
    .map((r) => ({ ...r, profit: r.collected - r.expenses }))
    .sort((a, b) => b.collected - a.collected || b.billed - a.billed);

  const cats = new Map<string, number>();
  for (const e of expenses.data ?? []) cats.set(e.category, (cats.get(e.category) ?? 0) + n(e.amount));
  const categories: CategoryRow[] = [...cats.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);

  const totals = months.reduce(
    (t, m) => ({ income: t.income + m.income, expenses: t.expenses + m.expenses, profit: t.profit + m.profit }),
    { income: 0, expenses: 0, profit: 0 },
  );
  return { year, months, clients: clientRows, categories, totals };
}

/** Years that have any money recorded, plus the current year. */
export async function reportYears(current: number) {
  const supabase = await createClient();
  const [p, e] = await Promise.all([
    supabase.from("payments").select("paid_on").order("paid_on").limit(1),
    supabase.from("expenses").select("spent_on").order("spent_on").limit(1),
  ]);
  const first = Math.min(
    current,
    ...[p.data?.[0]?.paid_on, e.data?.[0]?.spent_on].filter(Boolean).map((d) => Number(String(d).slice(0, 4))),
  );
  return Array.from({ length: current - first + 1 }, (_, i) => current - i);
}
