import { Bell, Search } from "lucide-react";
import { signOut } from "@/app/login/actions";

export function Topbar({ name }: { name: string }) {
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");
  return (
    <header className="flex h-16 items-center gap-4 border-b border-line bg-surface px-6">
      <label className="flex max-w-md flex-1 items-center gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink-2">
        <Search className="h-4 w-4" />
        <input
          placeholder="Search clients, projects, invoices…"
          className="w-full bg-transparent outline-none placeholder:text-ink-2/70"
        />
      </label>
      <div className="ml-auto flex items-center gap-3">
        <button className="relative rounded-lg p-2 text-ink-2 hover:bg-surface-2" aria-label="Notifications">
          <Bell className="h-5 w-5" strokeWidth={1.75} />
        </button>
        <div className="flame-bg grid h-8 w-8 place-items-center rounded-full text-xs font-semibold text-white">
          {initials || "A"}
        </div>
        <form action={signOut}>
          <button className="text-sm text-ink-2 hover:text-ink">Sign out</button>
        </form>
      </div>
    </header>
  );
}
