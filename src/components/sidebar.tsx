import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function Sidebar() {
  return (
    <aside className="sidebar-scroll sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-sidebar text-sidebar-ink md:flex">
      <div className="flex h-16 shrink-0 items-center gap-2 px-6 text-white">
        <Logo />
        <span className="rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-widest text-sidebar-ink/70">Ops</span>
      </div>
      <div className="flex flex-1 flex-col pb-4 pt-4">
        <NavLinks />
        <p className="px-6 pt-3 text-[11px] text-sidebar-ink/45">Igniting your local business.</p>
      </div>
    </aside>
  );
}
