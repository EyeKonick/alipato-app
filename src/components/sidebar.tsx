import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function Sidebar() {
  return (
    <aside className="sidebar-scroll sticky top-3 hidden h-[calc(100dvh-1.5rem)] w-60 shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-surface md:flex">
      <div className="flex h-20 shrink-0 items-center gap-2 border-b border-line px-5">
        <Logo />
        <span className="rounded-full bg-surface-2 px-2 py-1 text-[10px] font-medium uppercase tracking-widest text-flame-1">Ops</span>
      </div>
      <div className="flex flex-1 flex-col pb-4 pt-4">
        <NavLinks />
      </div>
    </aside>
  );
}
