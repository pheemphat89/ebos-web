import Link from "next/link";
import { LayoutDashboard, Package, ShoppingCart, BarChart3, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mobile tab bar, shown below `lg` where the Sidebar is hidden.
 *
 * Five destinations only. The full navigation has ~14 entries; cramming
 * them into a tab bar would make every one too small to hit, so this
 * carries the highest-traffic screens and the rest stay reachable from
 * within those pages.
 */
const TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/sales", label: "Sales", icon: ShoppingCart },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/ai", label: "AI", icon: Sparkles },
] as const;

export function BottomNav({ activeHref }: { activeHref: string }) {
  return (
    <nav className="sticky bottom-0 z-10 flex border-t border-[var(--color-border)] bg-[var(--color-surface)] lg:hidden">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeHref === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors",
              active ? "text-[var(--color-accent)]" : "text-[var(--color-ink-subtle)]"
            )}
          >
            <Icon className="h-4.5 w-4.5" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
