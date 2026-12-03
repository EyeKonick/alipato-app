import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Settings" };

export default function Page() {
  return (
    <ComingSoon
      title="Settings"
      items={["Team members and profiles", "Company details used on PDFs", "Discord webhook for alerts, plan templates"]}
    />
  );
}
