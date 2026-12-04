import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { registerFonts } from "@/lib/pdf/fonts";
import { QuotePdf } from "@/lib/pdf/quote-pdf";
import { getQuote } from "@/lib/server/quotes";
import { createClient } from "@/lib/supabase/server";

export async function GET(_req: Request, ctx: RouteContext<"/quotes/[id]/pdf">) {
  const { id } = await ctx.params;
  const [q, settings] = await Promise.all([
    getQuote(id),
    createClient().then((s) => s.from("app_settings").select("*").eq("id", 1).maybeSingle()),
  ]);
  if (!q) return new Response("Quote not found", { status: 404 });

  registerFonts();
  const company = settings.data ?? {};
  const pdf = await renderToBuffer(
    createElement(QuotePdf, {
      q: {
        number: q.number,
        quote_date: q.quote_date,
        valid_until: q.valid_until,
        payment_terms: q.payment_terms,
        project_description: q.project_description,
        client_name: q.client.company_name,
        attn: q.client.contact_name
          ? [q.client.contact_name, q.client.contact_position].filter(Boolean).join(", ")
          : "Management Team",
        items: q.items,
        company: {
          name: company.company_name ?? "Alipato Digital Growth & IT Solutions",
          email: company.company_email ?? null,
          phone: company.company_phone ?? null,
        },
      },
    }) as Parameters<typeof renderToBuffer>[0],
  );

  const safe = `${q.client.company_name}`.replace(/[^\w-]+/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safe}_Quotation_${q.number}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
