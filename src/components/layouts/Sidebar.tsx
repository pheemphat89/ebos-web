"use client";

import Link from "next/link";
import { NAV_ITEMS, NAV_GROUP_ORDER, APP_NAME } from "@/config/navigation";
import { canAccessGroup, ROLE_LABELS, type Role } from "@/config/roles";
import { tr, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Desktop sidebar + mobile drawer, ported from Document/New Layout EBOS.
 *
 * Collapsing to an icon rail (w-16) is the reason this is a Client
 * Component: it is genuine local UI state with no server meaning. Page
 * content is still server-rendered and passed through as children by
 * AppShell, so only the chrome ships to the browser.
 */
export function Sidebar({
  activeHref,
  lang,
  role,
  collapsed,
  mobileOpen,
  onClose,
}: {
  activeHref: string;
  lang: Lang;
  role: Role;
  collapsed: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {/* Scrim. Only rendered on mobile — on desktop the sidebar is
          permanent and must never be dimmed behind an overlay. */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-full flex-col bg-[var(--color-primary)] transition-all duration-300",
          collapsed ? "w-16" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:relative lg:translate-x-0"
        )}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-sm font-bold text-white">
            E
          </span>
          {!collapsed && (
            <span className="text-sm font-semibold leading-tight text-white">{APP_NAME}</span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-3">
          {NAV_GROUP_ORDER.map((group) => {
            // A group the role cannot access is omitted entirely rather
            // than shown disabled: a locked door still tells you what is
            // behind it, and these divisions are organisational, not a
            // paywall to upsell.
            if (!canAccessGroup(role, group)) return null;
            const items = NAV_ITEMS.filter((n) => n.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="mb-1">
                {!collapsed && (
                  <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-white/40">
                    {tr(group, lang)}
                  </div>
                )}
                {items.map((item) => {
                  const Icon = item.icon;
                  const label = tr(item.labelKey, lang);
                  const active = activeHref === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      title={collapsed ? label : undefined}
                      className={cn(
                        "mx-2 my-px flex items-center gap-3 rounded-[var(--radius-sm)] py-2 text-sm transition-colors",
                        collapsed ? "w-10 justify-center px-0" : "px-3",
                        active
                          ? "bg-[var(--color-accent)] text-white"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 hover:bg-white/10",
              collapsed && "justify-center px-0"
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-xs font-semibold text-white">
              E
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-white">EBOS</span>
                <span className="block truncate text-[11px] text-white/50">
                  {ROLE_LABELS[role][lang]}
                </span>
              </span>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}
