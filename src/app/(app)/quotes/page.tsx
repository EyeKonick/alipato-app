import Link from "next/link";
import { FileSignature, Layers, Plus } from "lucide-react";
import { Badge, ButtonLink, Card, Empty, PageHeader } from "@/components/ui";
import { formatDate, formatPeso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { QUOTE_STATUSES, quoteStatusLabel, quoteTotals } from "@/lib/types";

export const metadata = { title: "Quotes" };
export const instant = false;

export default async function QuotesPage({ searchParams }: PageProps<"/quotes">) {
  const { status } = await searchParams;
  const filter = typeof status === "string" && QUOTE_STATUSES.some((s) => s.value === status) ? status : "";
  const supabase = await createClient();
  let q = supabase
    .from("quotes")
    .select("id, number, title, status, quote_date, valid_until, payment_terms, client:clients(id, company_name), quote_items(billing, qty, unit_price)")
    .order("created_at", { ascending: false });
  if (filter) q = q.eq("status", filter);
  const { data } = await q;

  return (
    <>
      <PageHeader
        title="Quotes"
        subtitle="Quotations sent to clients. Agreements come from accepted quotes."
        action={
          <div className="flex gap-2">
            <ButtonLink variant="ghost" href="/agreements"><FileSignature className="h-4 w-4" /> Agreements</ButtonLink>
            <ButtonLink variant="ghost" href="/quotes/templates"><Layers className="h-4 w-4" /> Plans</ButtonLink>
            <ButtonLink href="/quotes/new"><Plus className="h-4 w-4" /> New quote</ButtonLink>
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {[{ value: "", label: "All" }, ...QUOTE_STATUSES].map((s) => (
          <Link key={s.value} href={s.value ? `/quotes?status=${s.value}` : "/quotes"}
            className={`rounded-full px-3 py-1 text-xs ${filter === s.value ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {s.label}
          </Link>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        {data?.length ? (
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3 font-medium">Quote</th><th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 text-right font-medium">One-time</th><th className="px-5 py-3 text-right font-medium">Monthly</th>
                <th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((q) => {
                const c = q.client as unknown as { id: string; company_name: string } | null;
                const t = quoteTotals((q.quote_items ?? []).map((i) => ({ billing: i.billing, qty: Number(i.qty), unit_price: Number(i.unit_price) })), q.payment_terms);
                return (
                  <tr key={q.id} className="hover:bg-surface-2/60">
                    <td className="px-5 py-3">
                      <Link href={`/quotes/${q.id}`} className="font-medium hover:text-flame-1">{q.title}</Link>
                      <p className="text-xs text-ink-2">{q.number}</p>
                    </td>
                    <td className="px-5 py-3">{c ? <Link href={`/clients/${c.id}`} className="hover:text-flame-1">{c.company_name}</Link> : "—"}</td>
                    <td className="px-5 py-3 text-right">{formatPeso(t.oneTime)}</td>
                    <td className="px-5 py-3 text-right">{t.monthly ? `${formatPeso(t.monthly)}/mo` : "—"}</td>
                    <td className="px-5 py-3"><Badge tone={q.status}>{quoteStatusLabel(q.status)}</Badge></td>
                    <td className="px-5 py-3 text-ink-2">{formatDate(q.quote_date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No quotes yet.</Empty>}
      </Card>
    </>
  );
}
