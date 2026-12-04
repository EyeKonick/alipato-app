import { syncBilling } from "@/lib/server/billing";
import { runReminders } from "@/lib/server/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

// Runs once a day (vercel.json, 00:00 UTC = 8:00 in Manila).
// Vercel Cron sends "Authorization: Bearer $CRON_SECRET".
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = createAdminClient();
  const billing = await syncBilling(supabase);
  const reminders = await runReminders(supabase);
  return Response.json({ ok: true, billing, reminders });
}
