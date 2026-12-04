import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, billingDatesBetween, todayISO } from "@/lib/dates";

/**
 * Creates any missing monthly retainer invoices up to today and marks unpaid invoices
 * overdue once their grace period has passed. Safe to run any number of times.
 */
export async function syncBilling(supabase: SupabaseClient, today = todayISO()) {
  const { data: retainers } = await supabase
    .from("retainers")
    .select("id, client_id, project_id, agreement_id, plan_name, amount, billing_day, start_date, end_date, grace_days")
    .eq("active", true);

  const rows = (retainers ?? []).flatMap((r) => {
    const until = r.end_date && r.end_date < today ? r.end_date : today;
    return billingDatesBetween(r.start_date, until, r.billing_day).map((d) => ({
      client_id: r.client_id,
      project_id: r.project_id,
      agreement_id: r.agreement_id,
      retainer_id: r.id,
      kind: "retainer",
      description: `${r.plan_name} · ${new Date(`${d}T00:00:00Z`).toLocaleDateString("en-PH", { month: "long", year: "numeric", timeZone: "UTC" })}`,
      amount: r.amount,
      issue_date: d,
      due_date: d,
      period_start: d,
      status: "due",
    }));
  });

  let created = 0;
  if (rows.length) {
    const { data } = await supabase
      .from("invoices")
      .upsert(rows, { onConflict: "retainer_id,period_start", ignoreDuplicates: true })
      .select("id");
    created = data?.length ?? 0;
  }

  // Overdue = still unpaid after the due date plus the grace period (7 days by default).
  const { data: open } = await supabase
    .from("invoices")
    .select("id, due_date, retainer:retainers(grace_days), agreement:agreements(grace_days)")
    .eq("status", "due")
    .lt("due_date", today);
  const overdueIds = (open ?? [])
    .filter((i) => {
      const r = i.retainer as unknown as { grace_days: number } | null;
      const a = i.agreement as unknown as { grace_days: number } | null;
      const grace = r?.grace_days ?? a?.grace_days ?? 7;
      return addDays(i.due_date, grace) < today;
    })
    .map((i) => i.id);
  if (overdueIds.length) await supabase.from("invoices").update({ status: "overdue" }).in("id", overdueIds);

  return { created, overdue: overdueIds.length };
}

/** Sets an invoice to paid once its payments cover the amount (or back to due if they no longer do). */
export async function settleInvoice(supabase: SupabaseClient, invoiceId: string) {
  const [{ data: inv }, { data: pays }] = await Promise.all([
    supabase.from("invoices").select("amount, status, due_date").eq("id", invoiceId).single(),
    supabase.from("payments").select("amount").eq("invoice_id", invoiceId),
  ]);
  if (!inv || inv.status === "void" || inv.status === "draft") return;
  const paid = (pays ?? []).reduce((t, p) => t + Number(p.amount), 0);
  const status = paid + 0.005 >= Number(inv.amount) ? "paid" : inv.status === "paid" ? "due" : inv.status;
  if (status !== inv.status) await supabase.from("invoices").update({ status }).eq("id", invoiceId);
}
