"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Replays the page's arrival on every route change (search-param changes, such as tabs, stay put). */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  );
}
