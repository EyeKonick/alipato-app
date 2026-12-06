import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, todayISO } from "@/lib/dates";
import { formatDate, formatPeso } from "@/lib/format";
import { notifyOnce, postDiscord, teamIds } from "./notify";

/**
 * The daily reminders (run by the cron with the service-role client). Each reminder carries a key,
 * so running this twice a day, or re-running after a failure, never repeats one.
 * New reminders also go to Discord as one morning digest.
 */
export async function runReminders(admin: SupabaseClient, today = todayISO()) {
  const tomorrow = addDays(today, 1);
  const team = await teamIds(admin);
  const digest: string[] = [];
  let sent = 0;

  // Tasks: the day before, on the day, and once when overdue. To the assignee (or whoever made it).
  const { data: tasks } = await admin
    .from("tasks")
    .select("id, title, due_date, assignee_id, created_by, assignee:profiles!tasks_assignee_id_fkey(full_name, email)")
    .neq("status", "done")
    .not("due_date", "is", null)
    .lte("due_date", tomorrow);
  for (const t of tasks ?? []) {
    const who = (t.assignee_id ?? t.created_by) as string | null;
    if (!who || !team.includes(who)) continue; // nobody, or a deactivated member
    const [kind, key, title] =
      t.due_date === tomorrow ? ["task_due", `task_due_soon:${t.id}:${t.due_date}`, `Due tomorrow: ${t.title}`]
      : t.due_date === today ? ["task_due", `task_due:${t.id}:${t.due_date}`, `Due today: ${t.title}`]
      : ["task_overdue", `task_overdue:${t.id}:${t.due_date}`, `Overdue since ${formatDate(t.due_date!)}: ${t.title}`];
    const n = await notifyOnce(admin, [who], { kind, title, link: `/tasks/${t.id}`, dedupeKey: key });
    if (n) {
      sent += n;
      const a = t.assignee as unknown as { full_name: string; email: string } | null;
      digest.push(`🗂️ ${title}${a ? ` · ${a.full_name || a.email.split("@")[0]}` : ""}`);
    }
  }

  // Invoices: due within three days, and once when they turn overdue. To the whole team.
  const { data: invoices } = await admin
    .from("invoices")
    .select("id, description, amount, due_date, status, client:clients(company_name), payments(amount)")
    .or(`status.eq.overdue,and(status.eq.due,due_date.gte.${today},due_date.lte.${addDays(today, 3)})`);
  for (const i of invoices ?? []) {
    const paid = ((i.payments ?? []) as { amount: number }[]).reduce((s, p) => s + Number(p.amount), 0);
    const left = Math.max(0, Number(i.amount) - paid);
    const client = (i.client as unknown as { company_name: string } | null)?.company_name ?? "Client";
    const overdue = i.status === "overdue";
    const title = overdue
      ? `Overdue: ${client} owes ${formatPeso(left)}`
      : `Payment due ${i.due_date === today ? "today" : formatDate(i.due_date)}: ${client} · ${formatPeso(left)}`;
    const n = await notifyOnce(admin, team, {
      kind: overdue ? "invoice_overdue" : "invoice_due",
      title,
      body: i.description,
      link: `/billing/invoices/${i.id}`,
      dedupeKey: overdue ? `invoice_overdue:${i.id}` : `invoice_due:${i.id}:${i.due_date}`,
    });
    if (n) { sent += n; digest.push(`${overdue ? "🔴" : "🟠"} ${title} — ${i.description}`); }
  }

  // Domains, hosting and tools renewing within a week. To the whole team.
  const { data: subs } = await admin
    .from("subscriptions")
    .select("id, name, vendor, amount, next_renewal")
    .eq("active", true)
    .lte("next_renewal", addDays(today, 7));
  for (const s of subs ?? []) {
    const title = `Renews ${s.next_renewal < today ? `since ${formatDate(s.next_renewal)}` : s.next_renewal === today ? "today" : formatDate(s.next_renewal)}: ${s.name} · ${formatPeso(Number(s.amount))}`;
    const n = await notifyOnce(admin, team, {
      kind: "renewal_soon",
      title,
      body: s.vendor,
      link: `/expenses/subscriptions/${s.id}`,
      dedupeKey: `renewal:${s.id}:${s.next_renewal}`,
    });
    if (n) { sent += n; digest.push(`🔁 ${title}${s.vendor ? ` (${s.vendor})` : ""}`); }
  }

  let discord: { ok: boolean; reason?: string } = { ok: true };
  if (digest.length) {
    const lines = digest.length > 25 ? [...digest.slice(0, 25), `…and ${digest.length - 25} more in the app.`] : digest;
    discord = await postDiscord(admin, { title: `☀️ Reminders for ${formatDate(today)}`, lines, link: "/" });
  }
  return { sent, items: digest.length, discord: discord.ok ? "sent" : discord.reason };
}
