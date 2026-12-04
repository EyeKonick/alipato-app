import Link from "next/link";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { formatDate, formatPeso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Agreements" };
export const instant = false;

export default async function AgreementsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("agreements")
    .select("id, title, status, agreement_date, total_project_fee, monthly_retainer, client:clients(id, company_name)")
    .order("agreement_date", { ascending: false });
  return (
    <>
      <PageHeader title="Agreements" subtitle="Create one from an accepted quote (open the quote → Create agreement)." />
      <Card className="overflow-x-auto p-0">
        {data?.length ? (
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-ink-2">
              <tr><th className="px-5 py-3 font-medium">Agreement</th><th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 text-right font-medium">Project fee</th><th className="px-5 py-3 text-right font-medium">Retainer</th>
                <th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((a) => {
                const c = a.client as unknown as { id: string; company_name: string };
                return (
                  <tr key={a.id} className="hover:bg-surface-2/60">
                    <td className="px-5 py-3"><Link href={`/agreements/${a.id}`} className="font-medium hover:text-flame-1">{a.title}</Link></td>
                    <td className="px-5 py-3">{c.company_name}</td>
                    <td className="px-5 py-3 text-right">{formatPeso(Number(a.total_project_fee))}</td>
                    <td className="px-5 py-3 text-right">{Number(a.monthly_retainer) ? `${formatPeso(Number(a.monthly_retainer))}/mo` : "—"}</td>
                    <td className="px-5 py-3"><Badge tone={a.status === "signed" ? "accepted" : a.status === "terminated" ? "cancelled" : a.status}>{a.status}</Badge></td>
                    <td className="px-5 py-3 text-ink-2">{formatDate(a.agreement_date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No agreements yet.</Empty>}
      </Card>
    </>
  );
}
