import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { boldRuns } from "@/lib/agreement-template";
import { formatDate, formatPeso } from "@/lib/format";
import { getAgreement } from "@/lib/server/agreements";
import { createClient } from "@/lib/supabase/server";
import { deleteAgreement, markSigned, setAgreementStatus, setLaunch } from "../actions";

export const instant = false;

const STATUS_LABEL: Record<string, string> = { draft: "Draft", sent: "Sent", signed: "Signed", terminated: "Terminated" };

export default async function AgreementPage({ params }: PageProps<"/agreements/[id]">) {
  const { id } = await params;
  const a = await getAgreement(id);
  if (!a) notFound();
  const supabase = await createClient();
  const [{ data: invoices }, { data: retainer }] = await Promise.all([
    supabase.from("invoices").select("id, description, amount, due_date, status").eq("agreement_id", id).neq("kind", "retainer").order("due_date"),
    supabase.from("retainers").select("id, plan_name, amount, start_date, billing_day, active").eq("agreement_id", id).maybeSingle(),
  ]);
  const split = a.payment_terms === "split_50_50";
  const half = Math.round(a.total_project_fee * 50) / 100;

  return (
    <>
      <PageHeader
        title="Service Agreement"
        subtitle={`${a.title} · ${a.client.company_name}`}
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink variant="ghost" href={`/agreements/${id}/edit`}><Pencil className="h-4 w-4" /> Edit</ButtonLink>
            <a href={`/agreements/${id}/pdf`} target="_blank" rel="noreferrer"
              className="flame-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm">
              <Download className="h-4 w-4" /> Agreement PDF
            </a>
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-5 grid gap-3 text-sm sm:grid-cols-3">
            <Info label="Client"><Link href={`/clients/${a.client.id}`} className="hover:text-flame-1">{a.client.company_name}</Link></Info>
            <Info label="Agreement date">{formatDate(a.agreement_date)}</Info>
            <Info label="Representative">{[a.client_rep_name, a.client_rep_position].filter(Boolean).join(", ") || "—"}</Info>
          </div>
          <div className="space-y-5 border-t border-line pt-5">
            {a.sections.map((s, i) => (
              <div key={i}>
                <h3 className="border-l-2 border-ink pl-2 text-sm font-semibold">{String(i + 1).padStart(2, "0")} / {s.heading}</h3>
                {s.body.split("\n").filter(Boolean).map((para, k) => (
                  <p key={k} className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    {boldRuns(para).map((r, n) => (r.bold ? <strong key={n} className="text-ink">{r.text}</strong> : r.text))}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Status">
            <div className="mb-3"><Badge tone={a.status === "signed" ? "accepted" : a.status === "terminated" ? "cancelled" : a.status}>{STATUS_LABEL[a.status]}</Badge></div>
            {a.status !== "signed" && a.status !== "terminated" && (
              <form action={markSigned.bind(null, id)} className="mb-2">
                <button className="flame-bg w-full rounded-lg px-4 py-2 text-sm font-medium text-white">Mark signed / agreed</button>
                <p className="mt-2 text-xs text-ink-2">Creates the payment invoices{a.monthly_retainer > 0 ? " and starts the retainer once the launch date is set" : ""}.</p>
              </form>
            )}
            <form action={setAgreementStatus.bind(null, id)} className="flex flex-wrap gap-1.5">
              {a.status === "draft" && <button name="status" value="sent" className="rounded-full border border-line px-3 py-1 text-xs text-ink-2 hover:text-ink">Mark sent</button>}
              {a.status === "signed" && <button name="status" value="terminated" className="rounded-full border border-line px-3 py-1 text-xs text-ink-2 hover:text-bad">End agreement (stops retainer)</button>}
            </form>
          </Card>

          <Card title="Fees">
            <dl className="space-y-2 text-sm">
              <Row label="Total project fee" value={formatPeso(a.total_project_fee)} />
              {split && <><Row label="Initial 50%" value={formatPeso(half)} /><Row label="Final 50%" value={formatPeso(a.total_project_fee - half)} /></>}
              {a.monthly_retainer > 0 && <Row label="Monthly retainer" value={`${formatPeso(a.monthly_retainer)}/mo`} />}
            </dl>
          </Card>

          {a.monthly_retainer > 0 && (
            <Card title="Launch & retainer">
              {retainer ? (
                <p className="text-sm">
                  {retainer.plan_name}: {formatPeso(Number(retainer.amount))}/mo, billed on day {retainer.billing_day} from {formatDate(retainer.start_date)}.
                  {!retainer.active && <span className="text-bad"> (stopped)</span>}
                </p>
              ) : (
                <form action={setLaunch.bind(null, id)} className="space-y-2">
                  <p className="text-sm text-ink-2">
                    {a.status === "signed" ? "Set the launch date to start monthly billing and make the final payment due." : "Set the launch date once you know it."}
                  </p>
                  <div className="flex gap-2">
                    <input type="date" name="launch_date" defaultValue={a.retainer_start ?? ""} required
                      className="flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm" />
                    <button className="rounded-lg bg-ink px-3 py-1.5 text-sm text-white">Save</button>
                  </div>
                </form>
              )}
            </Card>
          )}

          {invoices && invoices.length > 0 && (
            <Card title="Invoices">
              <ul className="space-y-2 text-sm">
                {invoices.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{i.description.split(" · ").pop()}</span>
                    <span className="flex shrink-0 items-center gap-2">{formatPeso(Number(i.amount))}<Badge tone={i.status}>{i.status}</Badge></span>
                  </li>
                ))}
              </ul>
              <Link href="/billing" className="m-arrow-link mt-3 inline-block text-sm text-flame-1 hover:text-ink">Record payments in Billing <span aria-hidden>→</span></Link>
            </Card>
          )}

          <form action={deleteAgreement.bind(null, id)}>
            <ConfirmButton message="Delete this agreement? Its invoices stay in Billing.">Delete agreement</ConfirmButton>
          </form>
        </div>
      </div>
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="text-xs uppercase tracking-wider text-ink-2">{label}</p><p className="mt-0.5">{children}</p></div>;
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><dt className="text-ink-2">{label}</dt><dd>{value}</dd></div>;
}
