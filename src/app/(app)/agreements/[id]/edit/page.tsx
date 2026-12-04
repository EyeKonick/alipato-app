import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { getAgreement } from "@/lib/server/agreements";
import { AgreementEditor } from "../../agreement-editor";

export const metadata = { title: "Edit agreement" };
export const instant = false;

export default async function EditAgreementPage({ params }: PageProps<"/agreements/[id]/edit">) {
  const { id } = await params;
  const a = await getAgreement(id);
  if (!a) notFound();
  return (
    <>
      <PageHeader title="Edit agreement" subtitle={a.client.company_name} />
      <AgreementEditor
        id={id}
        initial={{
          title: a.title, agreement_date: a.agreement_date,
          client_rep_name: a.client_rep_name ?? "", client_rep_position: a.client_rep_position ?? "",
          alipato_rep_name: a.alipato_rep_name ?? "", alipato_rep_position: a.alipato_rep_position ?? "",
          total_project_fee: a.total_project_fee, monthly_retainer: a.monthly_retainer,
          payment_terms: a.payment_terms, retainer_start: a.retainer_start ?? "", grace_days: a.grace_days,
          sections: a.sections,
        }}
      />
    </>
  );
}
