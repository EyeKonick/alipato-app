import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { expenseFormData } from "@/lib/server/expense-form-data";
import { createClient } from "@/lib/supabase/server";
import { deleteSubscription } from "../../actions";
import { SubscriptionForm, type SubscriptionRow } from "../../forms";

export const metadata = { title: "Edit subscription" };
export const instant = false;

export default async function EditSubscriptionPage({ params }: PageProps<"/expenses/subscriptions/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, d] = await Promise.all([supabase.from("subscriptions").select("*").eq("id", id).maybeSingle(), expenseFormData()]);
  if (!data) notFound();
  return (
    <>
      <PageHeader title={`Edit ${data.name}`} />
      <SubscriptionForm {...d} sub={{ ...data, amount: Number(data.amount) } as SubscriptionRow} />
      <form action={deleteSubscription.bind(null, id)} className="mt-4">
        <ConfirmButton message="Delete this subscription? Past renewal expenses are kept.">Delete subscription</ConfirmButton>
      </form>
    </>
  );
}
