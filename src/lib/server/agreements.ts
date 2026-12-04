import type { Section } from "@/lib/agreement-template";
import { createClient } from "@/lib/supabase/server";

export type AgreementRecord = {
  id: string; quote_id: string | null; client_id: string; project_id: string | null; title: string;
  agreement_date: string; client_rep_name: string | null; client_rep_position: string | null;
  alipato_rep_name: string | null; alipato_rep_position: string | null; sections: Section[];
  total_project_fee: number; monthly_retainer: number; retainer_start: string | null; grace_days: number;
  status: string; payment_terms: string; signed_at: string | null;
  client: { id: string; company_name: string };
  quote: { quote_date: string; number: string } | null;
};

export async function getAgreement(id: string): Promise<AgreementRecord | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("agreements")
    .select("*, client:clients(id, company_name), quote:quotes(quote_date, number)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    ...data,
    total_project_fee: Number(data.total_project_fee),
    monthly_retainer: Number(data.monthly_retainer),
    sections: (data.sections ?? []) as Section[],
  } as AgreementRecord;
}
