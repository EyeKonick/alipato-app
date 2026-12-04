import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { expenseFormData } from "@/lib/server/expense-form-data";
import { createClient } from "@/lib/supabase/server";
import { deleteExpense } from "../actions";
import { ExpenseForm, type ExpenseRow } from "../forms";

export const metadata = { title: "Edit expense" };
export const instant = false;

export default async function EditExpensePage({ params }: PageProps<"/expenses/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, d] = await Promise.all([supabase.from("expenses").select("*").eq("id", id).maybeSingle(), expenseFormData()]);
  if (!data) notFound();
  return (
    <>
      <PageHeader title="Edit expense" />
      <ExpenseForm {...d} expense={{ ...data, amount: Number(data.amount) } as ExpenseRow} />
      <form action={deleteExpense.bind(null, id)} className="mt-4">
        <ConfirmButton message="Delete this expense?">Delete expense</ConfirmButton>
      </form>
    </>
  );
}
