"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";

export function isActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href) || (href === "/quotes" && pathname.startsWith("/agreements"));
}

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex-1 space-y-0.5 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
              active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
            }`}
          >
            <span
              aria-hidden
              className={`flame-bg absolute inset-y-1.5 left-0 w-0.5 origin-center rounded-full transition-transform duration-200 ${
                active ? "scale-y-100" : "scale-y-0"
              }`}
            />
            <Icon
              className={`h-4 w-4 shrink-0 transition-colors ${active ? "text-flame-2" : "text-sidebar-ink/80 group-hover:text-white"}`}
              strokeWidth={1.75}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
