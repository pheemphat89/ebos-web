"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { BottomNav } from "./BottomNav";
import type { Lang } from "@/lib/i18n";
import type { Role } from "@/config/roles";

/**
 * The application frame, ported from Document/New Layout EBOS.
 *
 * Client-side because the sidebar collapses and the mobile drawer opens —
 * both are local UI state. `children` is still rendered on the server and
 * passed in as a prop, so page content and its data fetching never reach
 * the browser bundle; only this chrome does.
 *
 * The frame owns scrolling (`h-dvh overflow-hidden` with a scrollable
 * <main>) so the sidebar and top bar stay put while content moves.
 */
export function AppShell({
  title,
  subtitle,
  lang,
  role,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  lang: Lang;
  role: Role;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--color-canvas)]">
      <Sidebar
        activeHref={pathname}
        lang={lang}
        role={role}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopNavbar
          title={title}
          subtitle={subtitle}
          lang={lang}
          onOpenMobile={() => setMobileOpen(true)}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />

        {/* Bottom padding clears the mobile tab bar, which is fixed. */}
        <main className="flex-1 overflow-y-auto p-4 pb-24 lg:p-6 lg:pb-6">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
            {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
            {children}
          </div>
        </main>
      </div>

      <BottomNav activeHref={pathname} lang={lang} role={role} />
    </div>
  );
}
