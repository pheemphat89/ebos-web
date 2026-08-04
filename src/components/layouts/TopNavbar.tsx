import Link from "next/link";
import { Search, Bell } from "lucide-react";
import { APP_NAME } from "@/config/navigation";

/**
 * Sticky top bar: breadcrumb-style page title on the left, utilities on
 * the right. The brand mark only appears below `lg`, where the Sidebar is
 * hidden, so the two never show it at once.
 *
 * Search is rendered as a non-functional affordance deliberately — see the
 * comment on the button. It is disabled rather than fake-interactive so it
 * cannot mislead.
 */
export function TopNavbar({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 px-4 backdrop-blur-sm lg:px-6">
      <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
        <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[11px] font-bold text-white">
          E
        </span>
        <span className="text-sm font-semibold text-[var(--color-ink)]">{APP_NAME}</span>
      </Link>

      <div className="hidden min-w-0 flex-col lg:flex">
        <h1 className="truncate text-sm font-semibold text-[var(--color-ink)]">{title}</h1>
        {subtitle && (
          <p className="truncate text-xs text-[var(--color-ink-muted)]">{subtitle}</p>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1">
        {/* Command palette is in 05_UI_GUIDELINE's component list but has no
            index to search yet. Shown disabled so the shortcut hint stays
            discoverable without implying it works. */}
        <button
          type="button"
          disabled
          aria-label="Search (not yet available)"
          className="flex h-8 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-ink-subtle)] disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded bg-[var(--color-surface-muted)] px-1 font-sans text-[10px] sm:inline">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          disabled
          aria-label="Notifications (not yet available)"
          className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-ink-muted)] disabled:opacity-60"
        >
          <Bell className="h-4 w-4" />
        </button>

        <Link
          href="/settings"
          aria-label="Settings"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)] text-[11px] font-semibold text-white"
        >
          E
        </Link>
      </div>
    </header>
  );
}
