import Link from "next/link";
import { Plus } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { Badge, ButtonLink, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { formatDate, formatPeso } from "@/lib/format";
import { syncBilling } from "@/lib/server/billing";
import { createClient } from "@/lib/supabase/server";
import { deletePayment, toggleRetainer } from "./actions";
import { METHOD_OPTIONS } from "@/lib/types";

export const metadata = { title: "Billing & Income" };
export const instant = false;

const STATUS_FILTERS = [["open", "Unpaid"], ["overdue", "Overdue"], ["paid", "Paid"], ["draft", "Not yet due"], ["all", "All"]] as const;
const methodLabel = (m: string) => METHOD_OPTIONS.find(([v]) => v === m)?.[1] ?? m;
type ClientRef = { id: string; company_name: string } | null;

export default async function BillingPage({ searchParams }: PageProps<"/billing">) {
  const sp = await searchParams;
  const tab = sp.tab === "payments" || sp.tab === "retainers" ? sp.tab : "invoices";
  const status = typeof sp.status === "string" && STATUS_FILTERS.some(([v]) => v === sp.status) ? sp.status : "open";

  const supabase = await createClient();
  await syncBilling(supabase); // create this month's retainer invoices and flag overdue ones
  const today = todayISO();
  const monthStart = `${today.slice(0, 7)}-01`;

  const [collected, outstanding, retainers] = await Promise.all([
    supabase.from("payments").select("amount").gte("paid_on", monthStart),
    supabase.from("invoices").select("amount, status").in("status", ["due", "overdue"]),
    supabase.from("retainers").select("id, plan_name, amount, billing_day, start_date, end_date, active, client:clients(id, company_name)").order("active", { ascending: false }),
  ]);
  const sum = (r: { amount: number | string }[] | null) => (r ?? []).reduce((t, x) => t + Number(x.amount), 0);
  const overdueRows = (outstanding.data ?? []).filter((i) => i.status === "overdue");
  const mrr = sum((retainers.data ?? []).filter((r) => r.active));

  const tabs = [["invoices", "Invoices"], ["payments", "Payments received"], ["retainers", "Retainers"]] as const;

  return (
    <>
      <PageHeader
        title="Billing & Income"
        subtitle="Invoices from agreements and retainers, and every peso received."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink variant="ghost" href="/billing/retainers/new"><Plus className="h-4 w-4" /> Retainer</ButtonLink>
            <ButtonLink variant="ghost" href="/billing/invoices/new"><Plus className="h-4 w-4" /> Invoice</ButtonLink>
            <ButtonLink href="/billing/income/new"><Plus className="h-4 w-4" /> Record income</ButtonLink>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Collected this month" value={formatPeso(sum(collected.data))} />
        <Stat label="Unpaid invoices" value={formatPeso(sum(outstanding.data))} hint={`${outstanding.data?.length ?? 0} open`} />
        <Stat label="Overdue" value={formatPeso(sum(overdueRows))} hint={`${overdueRows.length} past the grace period`} />
        <Stat label="Monthly retainers" value={formatPeso(mrr)} accent />
      </div>

      <div className="mb-4 mt-8 flex gap-1 border-b border-line">
        {tabs.map(([v, label]) => (
          <Link key={v} href={v === "invoices" ? "/billing" : `/billing?tab=${v}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === v ? "border-flame-1 font-medium text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </div>

      {tab === "invoices" && <Invoices status={status} />}
      {tab === "payments" && <Payments />}
      {tab === "retainers" && (
        <Card className="overflow-x-auto p-0">
          {retainers.data?.length ? (
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
                <tr><th className="px-5 py-3 font-medium">Client</th><th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 text-right font-medium">Monthly</th><th className="px-5 py-3 font-medium">Bills on</th>
                  <th className="px-5 py-3 font-medium">Since</th><th className="px-5 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {retainers.data.map((r) => {
                  const c = r.client as unknown as ClientRef;
                  return (
                    <tr key={r.id} className={r.active ? "" : "text-ink-2"}>
                      <td className="px-5 py-3">{c ? <Link href={`/clients/${c.id}`} className="hover:text-flame-1">{c.company_name}</Link> : "—"}</td>
                      <td className="px-5 py-3">{r.plan_name}{!r.active && <span className="ml-2"><Badge tone="paused">paused</Badge></span>}</td>
                      <td className="px-5 py-3 text-right">{formatPeso(Number(r.amount))}</td>
                      <td className="px-5 py-3">Day {r.billing_day}</td>
                      <td className="px-5 py-3">{formatDate(r.start_date)}</td>
                      <td className="px-5 py-3 text-right">
                        <form action={toggleRetainer.bind(null, r.id, !r.active)}>
                          <button className="text-xs text-ink-2 hover:text-ink">{r.active ? "Pause" : "Resume"}</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <Empty>No retainers yet. They start when an agreement gets its launch date.</Empty>}
        </Card>
      )}
    </>
  );
}

async function Invoices({ status }: { status: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("invoices")
    .select("id, kind, description, amount, due_date, status, client:clients(id, company_name), payments(amount)")
    .order("due_date", { ascending: status === "open" || status === "overdue" || status === "draft" });
  if (status === "open") q = q.in("status", ["due", "overdue"]);
  else if (status !== "all") q = q.eq("status", status);
  const { data } = await q.limit(200);
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        {STATUS_FILTERS.map(([v, label]) => (
          <Link key={v} href={v === "open" ? "/billing" : `/billing?status=${v}`}
            className={`rounded-full px-3 py-1 text-xs ${status === v ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        {data?.length ? (
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3 font-medium">Invoice</th><th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th><th className="px-5 py-3 text-right font-medium">Balance</th>
                <th className="px-5 py-3 font-medium">Due</th><th className="px-5 py-3 font-medium">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((i) => {
                const c = i.client as unknown as ClientRef;
                const paid = (i.payments ?? []).reduce((t, p) => t + Number(p.amount), 0);
                return (
                  <tr key={i.id} className="hover:bg-surface-2/60">
                    <td className="px-5 py-3"><Link href={`/billing/invoices/${i.id}`} className="font-medium hover:text-flame-1">{i.description}</Link></td>
                    <td className="px-5 py-3">{c?.company_name ?? "—"}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{formatPeso(Number(i.amount))}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{i.status === "paid" || i.status === "void" ? "—" : formatPeso(Number(i.amount) - paid)}</td>
                    <td className="px-5 py-3 text-ink-2">{formatDate(i.due_date)}</td>
                    <td className="px-5 py-3"><Badge tone={i.status === "due" ? "sent" : i.status === "overdue" ? "cancelled" : i.status === "paid" ? "accepted" : "draft"}>{i.status === "draft" ? "not yet due" : i.status}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>{status === "open" ? "Nothing unpaid." : "No invoices here."}</Empty>}
      </Card>
    </>
  );
}

async function Payments() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select("id, amount, paid_on, method, reference, notes, client:clients(id, company_name), invoice:invoices(id, description), receiver:profiles(full_name, email)")
    .order("paid_on", { ascending: false })
    .limit(200);
  return (
    <Card className="overflow-x-auto p-0">
      {data?.length ? (
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
            <tr><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">From</th><th className="px-5 py-3 font-medium">For</th>
              <th className="px-5 py-3 font-medium">Method</th><th className="px-5 py-3 font-medium">Received by</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th><th className="px-5 py-3"></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((p) => {
              const c = p.client as unknown as ClientRef;
              const inv = p.invoice as unknown as { id: string; description: string } | null;
              const who = p.receiver as unknown as { full_name: string; email: string } | null;
              return (
                <tr key={p.id}>
                  <td className="px-5 py-3 text-ink-2">{formatDate(p.paid_on)}</td>
                  <td className="px-5 py-3">{c?.company_name ?? "—"}</td>
                  <td className="px-5 py-3">{inv ? <Link href={`/billing/invoices/${inv.id}`} className="hover:text-flame-1">{inv.description}</Link> : p.notes ?? "—"}</td>
                  <td className="px-5 py-3">{methodLabel(p.method)}{p.reference && <span className="block text-xs text-ink-2">{p.reference}</span>}</td>
                  <td className="px-5 py-3 text-ink-2">{who ? who.full_name || who.email.split("@")[0] : "—"}</td>
                  <td className="px-5 py-3 text-right font-medium tabular-nums">{formatPeso(Number(p.amount))}</td>
                  <td className="px-5 py-3 text-right">
                    <form action={deletePayment.bind(null, p.id)}>
                      <ConfirmButton message="Delete this payment record?" className="text-xs text-ink-2 hover:text-bad">Delete</ConfirmButton>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <Empty>No payments recorded yet.</Empty>}
    </Card>
  );
}
