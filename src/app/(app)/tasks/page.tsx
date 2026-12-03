import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Tasks" };

export default function Page() {
  return (
    <ComingSoon
      title="Tasks"
      items={["Assign tasks to a member with due date and priority", "To do / Doing / Done board linked to clients and projects", "Comments and notifications (bell + Discord)"]}
    />
  );
}
