import { Search } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { Bell, type BellItem } from "./bell";
import { MobileNav } from "./mobile-nav";

export function Topbar({ name, userId, notifications }: { name: string; userId: string; notifications: BellItem[] }) {
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");
  return (
    <header className="topbar sticky top-0 z-30 flex h-16 items-center gap-3 border border-line bg-surface px-4 sm:px-5 md:top-3 md:rounded-2xl">
      <MobileNav />
      <form action="/clients" role="search" className="flex min-w-0 max-w-md flex-1 items-center gap-2 rounded-full border border-line bg-bg px-3 py-2 text-sm text-ink-2 transition-[border-color,box-shadow] duration-150 hover:border-ink/20 focus-within:border-flame-1 focus-within:ring-3 focus-within:ring-flame-1/15">
        <Search className="h-4 w-4 shrink-0" />
        <input
          name="q"
          placeholder="Search clients…"
          aria-label="Search clients"
          className="w-full min-w-0 bg-transparent outline-none placeholder:text-ink-2/70"
        />
      </form>
      <div className="ml-auto flex items-center gap-1 sm:gap-3">
        <Bell userId={userId} initial={notifications} />
        <div className="flame-bg hidden h-8 w-8 place-items-center rounded-full text-xs font-semibold text-white sm:grid" title={name}>
          {initials || "A"}
        </div>
        <span className="hidden max-w-36 truncate text-sm font-medium lg:block">{name}</span>
        <form action={signOut}>
          <button className="rounded-lg px-2 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink">Sign out</button>
        </form>
      </div>
    </header>
  );
}
