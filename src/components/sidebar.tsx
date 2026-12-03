"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";
import { Logo } from "./logo";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-ink md:flex">
      <div className="px-5 py-6 text-white">
        <Logo />
        <p className="mt-1 pl-9 text-[11px] uppercase tracking-widest text-sidebar-ink/60">Ops</p>
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
              }`}
            >
              {active && <span className="flame-bg absolute inset-y-1.5 left-0 w-0.5 rounded-full" />}
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
      <p className="px-5 py-4 text-[11px] text-sidebar-ink/50">Igniting your local business.</p>
    </aside>
  );
}
