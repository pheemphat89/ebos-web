import Link from "next/link";
import { NAVIGATION, APP_NAME } from "@/config/navigation";
import { cn } from "@/lib/utils";

/**
 * Desktop navigation. A Server Component — it needs no state, only the
 * current path, which the parent already knows. Rendering it on the server
 * keeps the nav out of the client bundle entirely (06_DEVELOPMENT_RULE:
 * "Prefer Server Components when possible").
 *
 * Hidden below `lg`, where BottomNav takes over.
 */
export function Sidebar({ activeHref }: { activeHref: string }) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-5 lg:flex">
      <Link href="/dashboard" className="flex items-center gap-2 px-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[11px] font-bold text-white">
          E
        </span>
        <span className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">{APP_NAME}</span>
      </Link>

      <nav className="flex flex-col gap-5">
        {NAVIGATION.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-subtle)]">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              // Exact match only: /products must not stay highlighted while
              // the user is on /purchasing.
              const active = activeHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5 text-[13px] transition-colors",
                    active
                      ? "bg-[var(--color-accent-subtle)] font-medium text-[var(--color-accent)]"
                      : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-ink)]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.planned && (
                    <span className="rounded bg-[var(--color-surface-muted)] px-1 text-[9px] uppercase text-[var(--color-ink-subtle)]">
                      Soon
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
