import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { BottomNav } from "./BottomNav";

/**
 * The single application frame. Every page renders inside it, so layout
 * changes land in one file rather than in every route (06_DEVELOPMENT_RULE:
 * "Use reusable components", "Never duplicate business logic").
 *
 * `activeHref` is passed rather than read from usePathname() so the whole
 * shell stays a Server Component.
 */
export function AppShell({
  activeHref,
  title,
  subtitle,
  actions,
  children,
}: {
  activeHref: string;
  title: string;
  subtitle?: string;
  /** Page-level buttons rendered beside the heading. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[var(--color-canvas)]">
      <Sidebar activeHref={activeHref} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar title={title} subtitle={subtitle} />

        <main className="flex-1 px-4 py-5 lg:px-6 lg:py-6">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
            {/* Duplicated heading for mobile, where TopNavbar hides it to
                make room for the brand mark. */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="lg:hidden">
                <h1 className="text-lg font-semibold text-[var(--color-ink)]">{title}</h1>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{subtitle}</p>
                )}
              </div>
              {actions && <div className="ml-auto flex flex-wrap gap-2">{actions}</div>}
            </div>

            {children}
          </div>
        </main>

        <BottomNav activeHref={activeHref} />
      </div>
    </div>
  );
}
