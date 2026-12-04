import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { AgreementPdf } from "@/lib/pdf/agreement-pdf";
import { registerFonts } from "@/lib/pdf/fonts";
import { getAgreement } from "@/lib/server/agreements";
import { createClient } from "@/lib/supabase/server";

export async function GET(_req: Request, ctx: RouteContext<"/agreements/[id]/pdf">) {
  const { id } = await ctx.params;
  const [a, settings] = await Promise.all([
    getAgreement(id),
    createClient().then((s) => s.from("app_settings").select("company_website").eq("id", 1).maybeSingle()),
  ]);
  if (!a) return new Response("Agreement not found", { status: 404 });

  registerFonts();
  const pdf = await renderToBuffer(
    createElement(AgreementPdf, {
      a: {
        title: a.title,
        client_name: a.client.company_name,
        client_rep_name: a.client_rep_name,
        client_rep_position: a.client_rep_position,
        alipato_rep_name: a.alipato_rep_name,
        alipato_rep_position: a.alipato_rep_position,
        agreement_date: a.agreement_date,
        quote_date: a.quote?.quote_date ?? null,
        total_project_fee: a.total_project_fee,
        monthly_retainer: a.monthly_retainer,
        payment_terms: a.payment_terms,
        sections: a.sections,
        website: settings.data?.company_website ?? "www.alipatosolutions.com",
        signed: a.status === "signed",
      },
    }) as Parameters<typeof renderToBuffer>[0],
  );
  const safe = a.client.company_name.replace(/[^\w-]+/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safe}_Service_Agreement.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
