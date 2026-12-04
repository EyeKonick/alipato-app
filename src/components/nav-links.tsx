"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { NAV_FOOTER, NAV_GROUPS, type NavItem } from "./nav";

export function isActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href) || (href === "/quotes" && pathname.startsWith("/agreements"));
}

/**
 * The sidebar's one authored moment: the active marker (a lit pill with an ember edge) is a single
 * shared element, so on navigation it glides from the old item to the new one instead of blinking.
 */
export function NavLinks({ onNavigate, marker = "nav-active" }: { onNavigate?: () => void; marker?: string }) {
  const pathname = usePathname();

  const link = ({ href, label, icon: Icon }: NavItem) => {
    const active = isActive(href, pathname);
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`nav-item group relative flex min-h-9 items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] ${
          active ? "text-white" : "hover:text-white"
        }`}
      >
        {active && (
          <ViewTransition name={marker} share="nav-slide" default="none">
            <span aria-hidden className="nav-marker absolute inset-0 rounded-lg">
              <span className="flame-bg absolute inset-y-2 left-0 w-[3px] rounded-r-full" />
            </span>
          </ViewTransition>
        )}
        <Icon
          className={`relative h-4 w-4 shrink-0 ${active ? "text-flame-2" : "text-sidebar-ink/70 group-hover:text-white"}`}
          strokeWidth={1.75}
        />
        <span className="relative truncate">{label}</span>
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="flex flex-1 flex-col px-3">
      <div className="space-y-5">
        {NAV_GROUPS.map((g, i) => (
          <div key={g.label ?? i}>
            {g.label && (
              <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-sidebar-ink/45">{g.label}</p>
            )}
            <div className="space-y-0.5">{g.items.map(link)}</div>
          </div>
        ))}
      </div>
      <div className="mt-auto space-y-0.5 border-t border-white/[0.07] pt-3">{NAV_FOOTER.map(link)}</div>
    </nav>
  );
}
