import { createClient } from "@/lib/supabase/server";

export async function getClientOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("id, company_name").order("company_name");
  return data ?? [];
}
