import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { addDays } from "@/lib/dates";
import { registerFonts } from "@/lib/pdf/fonts";
import { ReportPdf } from "@/lib/pdf/report-pdf";
import { siteStats } from "@/lib/server/analytics";
import { createClient } from "@/lib/supabase/server";

const monthName = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** The monthly traffic & inquiry report a client receives (Corporate Care), as a one-page PDF. */
export async function GET(req: Request, ctx: RouteContext<"/analytics/[id]/report">) {
  const { id } = await ctx.params;
  const month = new URL(req.url).searchParams.get("month") ?? "";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return new Response("Choose a month (YYYY-MM).", { status: 400 });

  const from = `${month}-01`;
  const nextMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 10);
  const to = addDays(nextMonth, -1);
  const prevTo = addDays(from, -1);
  const prevFrom = `${prevTo.slice(0, 7)}-01`;

  const supabase = await createClient();
  const [{ data: site }, { data: settings }, stats, prev] = await Promise.all([
    supabase.from("sites").select("domain, project:projects(name, client:clients(company_name))").eq("id", id).maybeSingle(),
    supabase.from("app_settings").select("company_name, company_email, company_phone").eq("id", 1).maybeSingle(),
    siteStats(id, from, to),
    siteStats(id, prevFrom, prevTo),
  ]);
  if (!site) return new Response("Site not found", { status: 404 });
  const p = site.project as unknown as { name: string; client: { company_name: string } | null } | null;
  const client = p?.client?.company_name ?? site.domain;

  registerFonts();
  const pdf = await renderToBuffer(
    createElement(ReportPdf, {
      r: {
        client,
        domain: site.domain,
        monthLabel: monthName(month),
        prevLabel: monthName(prevFrom.slice(0, 7)).split(" ")[0],
        stats,
        prev,
        company: {
          name: settings?.company_name ?? "Alipato Digital Growth & IT Solutions",
          email: settings?.company_email ?? null,
          phone: settings?.company_phone ?? null,
        },
      },
    }) as Parameters<typeof renderToBuffer>[0],
  );
  const safe = client.replace(/[^\w-]+/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safe}_Website_Report_${month}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
