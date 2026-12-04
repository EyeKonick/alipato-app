import { PageHeader } from "@/components/ui";
import { expenseFormData } from "@/lib/server/expense-form-data";
import { SubscriptionForm } from "../../forms";

export const metadata = { title: "New subscription" };
export const instant = false;

export default async function NewSubscriptionPage() {
  const d = await expenseFormData();
  return (<><PageHeader title="New domain or subscription" /><SubscriptionForm {...d} /></>);
}
