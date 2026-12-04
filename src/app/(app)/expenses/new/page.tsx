import { PageHeader } from "@/components/ui";
import { expenseFormData } from "@/lib/server/expense-form-data";
import { ExpenseForm } from "../forms";

export const metadata = { title: "New expense" };
export const instant = false;

export default async function NewExpensePage() {
  const d = await expenseFormData();
  return (<><PageHeader title="New expense" /><ExpenseForm {...d} /></>);
}
