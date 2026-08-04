"use client";

import { Menu, PanelLeft, Search, Bell } from "lucide-react";
import { tr, type Lang } from "@/lib/i18n";
import { LanguageToggle } from "./LanguageToggle";

/**
 * Top bar: menu controls on the left, utilities on the right.
 *
 * Search and notifications are rendered disabled rather than as
 * fake-interactive controls — there is no search index and no
 * notification source yet, and a control that looks live but does
 * nothing is worse than one that plainly says it is not ready.
 */
export function TopNavbar({
  title,
  subtitle,
  lang,
  onOpenMobile,
  onToggleCollapse,
}: {
  title: string;
  subtitle?: string;
  lang: Lang;
  onOpenMobile: () => void;
  onToggleCollapse: () => void;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label={tr("openMenu", lang)}
          className="rounded-[var(--radius-md)] p-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={tr("toggleSidebar", lang)}
          className="hidden rounded-[var(--radius-md)] p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] lg:flex"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold leading-tight text-[var(--color-ink)]">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-[11px] text-[var(--color-ink-muted)] sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="relative hidden items-center sm:flex">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--color-ink-subtle)]" />
          <input
            type="text"
            disabled
            placeholder={tr("searchPlaceholder", lang)}
            className="w-36 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-ink)] outline-none transition-all placeholder:text-[var(--color-ink-subtle)] disabled:cursor-not-allowed disabled:opacity-70"
          />
        </div>

        <LanguageToggle lang={lang} />

        <button
          type="button"
          disabled
          aria-label={tr("notifications", lang)}
          className="relative rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-2 text-[var(--color-ink-muted)] disabled:opacity-70"
        >
          <Bell className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
