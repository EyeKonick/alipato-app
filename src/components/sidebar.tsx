import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-sidebar text-sidebar-ink md:flex">
      <div className="px-5 py-6 text-white">
        <Logo />
        <p className="mt-1 pl-9 text-[11px] uppercase tracking-widest text-sidebar-ink/60">Ops</p>
      </div>
      <NavLinks />
      <p className="px-5 py-4 text-[11px] text-sidebar-ink/50">Igniting your local business.</p>
    </aside>
  );
}
