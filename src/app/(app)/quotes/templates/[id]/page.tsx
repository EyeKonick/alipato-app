import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { getTemplates } from "@/lib/server/quotes";
import { deleteTemplate } from "../../actions";
import { TemplateEditor } from "../../template-editor";

export const metadata = { title: "Edit plan" };
export const instant = false;

export default async function EditTemplatePage({ params }: PageProps<"/quotes/templates/[id]">) {
  const { id } = await params;
  const t = (await getTemplates()).find((x) => x.id === id);
  if (!t) notFound();
  return (
    <>
      <PageHeader title={`Edit ${t.name}`} />
      <TemplateEditor initial={t} />
      <form action={deleteTemplate.bind(null, id)} className="mt-6">
        <ConfirmButton message={`Delete the plan "${t.name}"? Existing quotes are not affected.`}>Delete plan</ConfirmButton>
      </form>
    </>
  );
}
