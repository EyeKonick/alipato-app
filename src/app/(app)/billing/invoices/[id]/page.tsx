import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { formatDate, formatPeso } from "@/lib/format";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";
import { deleteInvoice, deletePayment, updateInvoice } from "../../actions";
import { METHOD_OPTIONS } from "@/lib/types";
import { PaymentForm } from "../../forms";

export const metadata = { title: "Invoice" };
export const instant = false;

export default async function InvoicePage({ params }: PageProps<"/billing/invoices/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: inv }, members, { data: { user } }] = await Promise.all([
    supabase.from("invoices")
      .select("*, client:clients(id, company_name), agreement:agreements(id, title), payments(id, amount, paid_on, method, reference, notes)")
      .eq("id", id).maybeSingle(),
    getMembers(),
    supabase.auth.getUser(),
  ]);
  if (!inv) notFound();
  const client = inv.client as { id: string; company_name: string };
  const agreement = inv.agreement as { id: string; title: string } | null;
  const payments = (inv.payments ?? []) as { id: string; amount: number; paid_on: string; method: string; reference: string | null; notes: string | null }[];
  const paid = payments.reduce((t, p) => t + Number(p.amount), 0);
  const balance = Math.max(0, Number(inv.amount) - paid);
  const open = inv.status === "due" || inv.status === "overdue";

  return (
    <>
      <PageHeader title={inv.description} subtitle={client.company_name} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="grid gap-4 text-sm sm:grid-cols-4">
              <Info label="Amount">{formatPeso(Number(inv.amount))}</Info>
              <Info label="Paid">{formatPeso(paid)}</Info>
              <Info label="Balance"><span className={balance > 0 ? "font-semibold" : ""}>{formatPeso(balance)}</span></Info>
              <Info label="Status"><Badge tone={inv.status === "due" ? "sent" : inv.status === "overdue" ? "cancelled" : inv.status === "paid" ? "accepted" : "draft"}>{inv.status === "draft" ? "not yet due" : inv.status}</Badge></Info>
              <Info label="Client"><Link href={`/clients/${client.id}`} className="hover:text-flame-1">{client.company_name}</Link></Info>
              <Info label="Issued">{formatDate(inv.issue_date)}</Info>
              <Info label="Due">{formatDate(inv.due_date)}</Info>
              <Info label="From">{agreement ? <Link href={`/agreements/${agreement.id}`} className="hover:text-flame-1">Agreement</Link> : inv.retainer_id ? "Retainer" : "Manual"}</Info>
            </div>
          </Card>
          {open && balance > 0 && (
            <Card title="Record a payment">
              <PaymentForm invoiceId={id} defaultAmount={balance} today={todayISO()} members={members} me={user!.id} />
            </Card>
          )}
          <Card title="Payments">
            {payments.length ? (
              <ul className="divide-y divide-line text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      {formatDate(p.paid_on)} · {METHOD_OPTIONS.find(([v]) => v === p.method)?.[1] ?? p.method}
                      {p.reference && <span className="text-ink-2"> · {p.reference}</span>}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-medium">{formatPeso(Number(p.amount))}</span>
                      <form action={deletePayment.bind(null, p.id)}>
                        <ConfirmButton message="Delete this payment?" className="text-xs text-ink-2 hover:text-bad">Delete</ConfirmButton>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-2">No payments yet.</p>}
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Adjust">
            <form action={updateInvoice.bind(null, id)} className="space-y-3 text-sm">
              <label className="block"><span className="text-ink-2">Amount (₱)</span>
                <input name="amount" type="number" min={0} step="0.01" defaultValue={Number(inv.amount)} className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
              <label className="block"><span className="text-ink-2">Due date</span>
                <input name="due_date" type="date" defaultValue={inv.due_date} className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
              <div className="flex flex-wrap gap-2">
                <button className="rounded-lg bg-ink px-3 py-1.5 text-white">Save</button>
                {inv.status === "draft" && <button name="status" value="due" className="rounded-lg border border-line px-3 py-1.5">Make it due now</button>}
                {inv.status !== "void" && inv.status !== "paid" && <button name="status" value="void" className="rounded-lg border border-line px-3 py-1.5 text-ink-2">Void</button>}
              </div>
            </form>
          </Card>
          {inv.retainer_id ? (
            <p className="px-1 text-xs text-ink-2">Retainer invoices are recreated each month; use Void instead of deleting.</p>
          ) : (
            <form action={deleteInvoice.bind(null, id)}>
              <ConfirmButton message="Delete this invoice? Recorded payments stay but are unlinked.">Delete invoice</ConfirmButton>
            </form>
          )}
        </div>
      </div>
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="text-xs uppercase tracking-wider text-ink-2">{label}</p><div className="mt-0.5">{children}</div></div>;
}
