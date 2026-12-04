import { PageHeader } from "@/components/ui";
import { TemplateEditor } from "../../template-editor";

export const metadata = { title: "New plan" };

export default function NewTemplatePage() {
  return (
    <>
      <PageHeader title="New plan" />
      <TemplateEditor initial={{ name: "", description: "", payment_terms: "full_upfront", items: [] }} />
    </>
  );
}
