"use client";

import { useState } from "react";
import Link from "next/link";
import { Home, PencilLine, BarChart3, CalendarRange, MoreHorizontal } from "lucide-react";
import { NAV_ITEMS } from "@/config/navigation";
import { canAccessGroup, type Role } from "@/config/roles";
import { tr, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Mobile tab bar with a "More" sheet, ported from Document/New Layout EBOS.
 *
 * Four primary destinations plus More. The full navigation has fourteen
 * entries; fitting them all into a tab bar would make every target too
 * small to hit reliably, so the rest live in the sheet.
 */
const PRIMARY_TABS = [
  { href: "/dashboard", labelKey: "home", icon: Home },
  { href: "/execution/sales", labelKey: "execute", icon: PencilLine },
  { href: "/reports/pnl", labelKey: "reports", icon: BarChart3 },
  { href: "/planning/budget", labelKey: "plan", icon: CalendarRange },
] as const;

export function BottomNav({
  activeHref,
  lang,
  role,
}: {
  activeHref: string;
  lang: Lang;
  role: Role;
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const visible = NAV_ITEMS.filter((i) => canAccessGroup(role, i.group));
  const visibleHrefs: string[] = visible.map((i) => i.href);
  // A primary tab whose group this role cannot access is dropped, so the
  // bar never offers a destination that would 404 on arrival.
  const tabs = PRIMARY_TABS.filter((t) => visibleHrefs.includes(t.href));
  const primaryHrefs: string[] = tabs.map((t) => t.href);
  const moreItems = visible.filter((i) => !primaryHrefs.includes(i.href));
  // "More" reads as active whenever the current page lives inside the sheet,
  // so the bar never shows nothing selected.
  const moreActive = moreItems.some((i) => i.href === activeHref);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--color-border)] bg-[var(--color-surface)] lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeHref === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors",
                active ? "text-[var(--color-accent)]" : "text-[var(--color-ink-muted)]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-tight">{tr(tab.labelKey, lang)}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors",
            moreActive ? "text-[var(--color-accent)]" : "text-[var(--color-ink-muted)]"
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-medium leading-tight">{tr("more", lang)}</span>
        </button>
      </nav>

      {moreOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-[var(--color-surface)] p-4 lg:hidden"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border-strong)]" />
            <div className="grid grid-cols-3 gap-2">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = activeHref === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-[var(--radius-lg)] p-3 text-center",
                      active
                        ? "bg-[var(--color-accent-subtle)] text-[var(--color-accent)]"
                        : "bg-[var(--color-surface-muted)] text-[var(--color-ink)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-medium leading-tight">{tr(item.labelKey, lang)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
