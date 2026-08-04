import Link from "next/link";
import { Home, Grid2x2, Users, Settings } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionary";

interface BottomNavProps {
  activeHref: string;
  dict: Dictionary;
}

/**
 * Mobile-only counterpart to Sidebar (which is `hidden md:flex`) — see
 * sitemap.md: "sidebar collapses to a bottom tab bar ... below the md
 * breakpoint." Primary routes only, matching the mockup's four-item bar.
 */
export function BottomNav({ activeHref, dict }: BottomNavProps) {
  const items = [
    { href: "/dashboard", icon: Home, label: dict.bottomNav.home },
    { href: "/dashboard#modules", icon: Grid2x2, label: dict.bottomNav.modules },
    { href: "/dashboard#board", icon: Users, label: dict.bottomNav.board },
    { href: "/settings", icon: Settings, label: dict.bottomNav.more },
  ] as const;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)] px-2 pb-3 pt-2 md:hidden">
      {items.map(({ href, icon: Icon, label }) => {
        // Modules/Board are same-page anchors on /dashboard, not separate
        // routes, so only Home and Settings can be meaningfully "active"
        // from server-rendered state (no client-side scroll spy here).
        const active = href.split("#")[0] === activeHref && !href.includes("#");
        return (
          <Link
            key={href}
            href={href as never}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              active ? "text-[var(--color-warning)]" : "text-[var(--color-ink-muted)]"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
