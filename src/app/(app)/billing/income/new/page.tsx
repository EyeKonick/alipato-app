import { Card, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { getClientOptions } from "@/lib/server/lookups";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";
import { PaymentForm } from "../../forms";

export const metadata = { title: "Record income" };
export const instant = false;

export default async function NewIncomePage() {
  const supabase = await createClient();
  const [clients, members, { data: { user } }] = await Promise.all([getClientOptions(), getMembers(), supabase.auth.getUser()]);
  return (
    <>
      <PageHeader title="Record other income" subtitle="Money received that isn't for an invoice: a tip, a one-off job, a referral fee." />
      <Card className="max-w-2xl">
        <PaymentForm invoiceId={null} today={todayISO()} clients={clients} members={members} me={user!.id} />
      </Card>
    </>
  );
}
