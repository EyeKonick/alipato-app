import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy, Download, FileSignature, Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { formatDate, formatPeso } from "@/lib/format";
import { getQuote } from "@/lib/server/quotes";
import { PAYMENT_TERMS, QUOTE_STATUSES, quoteStatusLabel, quoteTotals } from "@/lib/types";
import { createAgreementFromQuote, deleteQuote, duplicateQuote, setQuoteStatus } from "../actions";

export const instant = false;

export default async function QuotePage({ params }: PageProps<"/quotes/[id]">) {
  const { id } = await params;
  const q = await getQuote(id);
  if (!q) notFound();
  const t = quoteTotals(q.items, q.payment_terms);

  return (
    <>
      <PageHeader
        title={q.title}
        subtitle={`${q.number} · ${q.client.company_name}`}
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink variant="ghost" href={`/quotes/${id}/edit`}><Pencil className="h-4 w-4" /> Edit</ButtonLink>
            <form action={duplicateQuote.bind(null, id)}>
              <button className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-2">
                <Copy className="h-4 w-4" /> Duplicate
              </button>
            </form>
            <a href={`/quotes/${id}/pdf`} target="_blank" rel="noreferrer"
              className="flame-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm">
              <Download className="h-4 w-4" /> Quotation PDF
            </a>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="mb-4 grid gap-3 text-sm sm:grid-cols-3">
              <Info label="Client"><Link href={`/clients/${q.client.id}`} className="hover:text-flame-1">{q.client.company_name}</Link></Info>
              <Info label="Date">{formatDate(q.quote_date)}</Info>
              <Info label="Valid until">{q.valid_until ? formatDate(q.valid_until) : "—"}</Info>
            </div>
            {q.project_description && <p className="border-t border-line pt-4 text-sm text-ink-2">{q.project_description}</p>}
          </Card>
          <Card className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
                <tr><th className="px-5 py-3 font-medium">Description</th><th className="px-5 py-3 text-right font-medium">Qty</th>
                  <th className="px-5 py-3 text-right font-medium">Price</th><th className="px-5 py-3 text-right font-medium">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-line align-top">
                {q.items.map((i, n) => (
                  <tr key={n}>
                    <td className="px-5 py-4">
                      <p className="font-medium">{i.title}</p>
                      {i.subtitle && <p className="text-[11px] uppercase tracking-wider text-ink-2">{i.subtitle}</p>}
                      {i.bullets.length > 0 && (
                        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-ink-2">
                          {i.bullets.map((b, k) => <li key={k}>{b}</li>)}
                        </ul>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">{i.qty}</td>
                    <td className="px-5 py-4 text-right">{formatPeso(i.unit_price)}{i.billing === "monthly" && "/mo"}</td>
                    <td className="px-5 py-4 text-right font-medium">{formatPeso(i.qty * i.unit_price)}{i.billing === "monthly" && "/mo"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Status">
            <div className="mb-3"><Badge tone={q.status}>{quoteStatusLabel(q.status)}</Badge></div>
            <form action={setQuoteStatus.bind(null, id)} className="flex flex-wrap gap-1.5">
              {QUOTE_STATUSES.filter((s) => s.value !== q.status).map((s) => (
                <button key={s.value} name="status" value={s.value}
                  className="rounded-full border border-line px-3 py-1 text-xs text-ink-2 hover:text-ink">
                  Mark {s.label.toLowerCase()}
                </button>
              ))}
            </form>
            <p className="mt-3 text-xs text-ink-2">Marking sent or accepted also moves the client along the pipeline.</p>
          </Card>
          <Card title="Agreement">
            <form action={createAgreementFromQuote.bind(null, id)}>
              <button className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">
                <FileSignature className="h-4 w-4" /> {q.status === "accepted" ? "Create / open agreement" : "Create agreement"}
              </button>
            </form>
            <p className="mt-2 text-xs text-ink-2">Fills in the service agreement from this quote&apos;s items and prices.</p>
          </Card>
          <Card title="Totals">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">One-time</dt><dd>{formatPeso(t.oneTime)}</dd></div>
              {t.monthly > 0 && <div className="flex justify-between"><dt className="text-ink-2">Monthly retainer</dt><dd>{formatPeso(t.monthly)}/mo</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-2">Terms</dt><dd className="text-right">{PAYMENT_TERMS.find((p) => p.value === q.payment_terms)?.label}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 font-semibold"><dt>Due upon approval</dt><dd className="flame-text">{formatPeso(t.dueNow)}</dd></div>
              {t.final > 0 && <div className="flex justify-between"><dt className="text-ink-2">On deployment</dt><dd>{formatPeso(t.final)}</dd></div>}
            </dl>
          </Card>
          <form action={deleteQuote.bind(null, id)}>
            <ConfirmButton message={`Delete quote ${q.number}?`}>Delete quote</ConfirmButton>
          </form>
        </div>
      </div>
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="text-xs uppercase tracking-wider text-ink-2">{label}</p><p className="mt-0.5">{children}</p></div>;
}
