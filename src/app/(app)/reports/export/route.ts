import { todayISO } from "@/lib/dates";
import { yearReport } from "@/lib/server/reports";
import { createClient } from "@/lib/supabase/server";

// Spreadsheet-safe CSV: quote every cell, and neutralise cells Excel would run as formulas.
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const current = Number(todayISO().slice(0, 4));
  const year = Number(url.searchParams.get("year")) || current;
  const kind = url.searchParams.get("kind") ?? "monthly";
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  let rows: unknown[][];

  if (kind === "monthly" || kind === "clients") {
    const r = await yearReport(year);
    rows = kind === "monthly"
      ? [["Month", "Income", "Expenses", "Profit", "Retainers (MRR)"], ...r.months.map((m) => [m.key, m.income, m.expenses, m.profit, m.mrr ?? ""])]
      : [["Client", "Invoiced", "Collected", "Costs", "Profit", "Still owed"], ...r.clients.map((c) => [c.name, c.billed, c.collected, c.expenses, c.profit, c.outstanding])];
  } else if (kind === "payments") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("payments")
      .select("paid_on, amount, method, reference, notes, client:clients(company_name), invoice:invoices(description), receiver:profiles(full_name, email)")
      .gte("paid_on", from).lte("paid_on", to).order("paid_on");
    rows = [["Date", "Client", "For", "Method", "Reference", "Received by", "Amount"],
      ...(data ?? []).map((p) => {
        const c = p.client as unknown as { company_name: string } | null;
        const i = p.invoice as unknown as { description: string } | null;
        const w = p.receiver as unknown as { full_name: string; email: string } | null;
        return [p.paid_on, c?.company_name ?? "", i?.description ?? p.notes ?? "", p.method, p.reference ?? "", w ? w.full_name || w.email : "", Number(p.amount)];
      })];
  } else if (kind === "expenses") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("expenses")
      .select("spent_on, description, category, amount, client:clients(company_name), payer:profiles(full_name, email)")
      .gte("spent_on", from).lte("spent_on", to).order("spent_on");
    rows = [["Date", "Expense", "Category", "For client", "Paid by", "Amount"],
      ...(data ?? []).map((e) => {
        const c = e.client as unknown as { company_name: string } | null;
        const w = e.payer as unknown as { full_name: string; email: string } | null;
        return [e.spent_on, e.description, e.category, c?.company_name ?? "Alipato", w ? w.full_name || w.email : "", Number(e.amount)];
      })];
  } else {
    return new Response("Unknown export", { status: 400 });
  }

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="alipato-${kind}-${year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
