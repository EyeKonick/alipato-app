import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Clients" };

export default function Page() {
  return (
    <ComingSoon
      title="Clients"
      items={["Client records: company, contact rep, phone, email, Facebook, lead source", "Pipeline stages: Lead → Demo → Quoted → Agreed → In development → Live", "Kanban and table views"]}
    />
  );
}
