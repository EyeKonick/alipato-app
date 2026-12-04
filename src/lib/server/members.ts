import { createClient } from "@/lib/supabase/server";

export async function getMembers() {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, email").eq("active", true).order("full_name");
  return (data ?? []).map((m) => ({ id: m.id, name: m.full_name || m.email.split("@")[0] }));
}
