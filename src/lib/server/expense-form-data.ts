import { todayISO } from "@/lib/dates";
import { getClientOptions } from "@/lib/server/lookups";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";

export async function expenseFormData() {
  const supabase = await createClient();
  const [clients, members, { data: { user } }] = await Promise.all([getClientOptions(), getMembers(), supabase.auth.getUser()]);
  return { clients, members, me: user!.id, today: todayISO() };
}
