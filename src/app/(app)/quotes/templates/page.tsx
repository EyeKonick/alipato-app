import Link from "next/link";
import { Plus } from "lucide-react";
import { ButtonLink, Card, Empty, PageHeader } from "@/components/ui";
import { formatPeso } from "@/lib/format";
import { getTemplates } from "@/lib/server/quotes";
import { quoteTotals } from "@/lib/types";

export const metadata = { title: "Plans" };
export const instant = false;

export default async function TemplatesPage() {
  const templates = await getTemplates();
  return (
    <>
      <PageHeader
        title="Plans"
        subtitle="Starting points for quotes. Prices can still be changed on each quote."
        action={<ButtonLink href="/quotes/templates/new"><Plus className="h-4 w-4" /> New plan</ButtonLink>}
      />
      {templates.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => {
            const tot = quoteTotals(t.items, t.payment_terms);
            return (
              <Link key={t.id} href={`/quotes/templates/${t.id}`} className="m-lift rounded-xl border border-line bg-surface p-5">
                <p className="font-medium">{t.name}</p>
                {t.description && <p className="mt-1 text-sm text-ink-2">{t.description}</p>}
                <p className="mt-4 text-xl font-semibold">{formatPeso(tot.oneTime)}</p>
                {tot.monthly > 0 && <p className="text-sm text-ink-2">+ {formatPeso(tot.monthly)}/month</p>}
                <p className="mt-3 text-xs text-ink-2">{t.items.length} item{t.items.length === 1 ? "" : "s"}</p>
              </Link>
            );
          })}
        </div>
      ) : <Card><Empty>No plans yet.</Empty></Card>}
    </>
  );
}
