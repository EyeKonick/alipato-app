import { getMembers } from "./members";
import { getClientOptions } from "./lookups";
import { createClient } from "@/lib/supabase/server";

export async function taskFormData() {
  const supabase = await createClient();
  const [members, clients, projects] = await Promise.all([
    getMembers(),
    getClientOptions(),
    supabase.from("projects").select("id, name, client_id").neq("status", "archived").order("name"),
  ]);
  return { members, clients, projects: projects.data ?? [] };
}
