import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Site Analytics" };

export default function Page() {
  return (
    <ComingSoon
      title="Site Analytics"
      items={["Tracking snippet for each deployed client site", "Visits, unique visitors, top pages, referrers, devices", "Clicks on call, Messenger, WhatsApp and form submits; monthly client report"]}
    />
  );
}
