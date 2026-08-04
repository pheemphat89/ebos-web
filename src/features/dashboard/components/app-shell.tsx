import { Sidebar } from "./sidebar";
import { TopBar } from "./topbar";
import { BottomNav } from "./bottom-nav";
import { getDictionary, getLocale } from "@/lib/i18n/locale";
import type { ModuleViewModel } from "../services/dashboard.service";

interface AppShellProps {
  modules: ModuleViewModel[];
  companyName: string;
  planName: string;
  userInitial: string;
  activeHref: string;
  children: React.ReactNode;
}

/**
 * Shared chrome (sidebar, topbar, mobile bottom nav) for every page behind
 * auth — dashboard, module detail, agent detail, data sources, settings.
 * Extracted from dashboard-view.tsx once a second page needed the same
 * shell, so none of those pages re-implement the layout by hand.
 *
 * Async so it can fetch the current locale's dictionary itself — every
 * caller renders this as plain JSX (`<AppShell ...>`) without awaiting it;
 * React resolves async Server Components rendered as children natively,
 * so this stays a one-line addition instead of threading `dict` through
 * every page that uses the shell.
 */
export async function AppShell({ modules, companyName, planName, userInitial, activeHref, children }: AppShellProps) {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <div className="flex min-h-screen bg-[var(--color-canvas)]">
      <Sidebar modules={modules} activeHref={activeHref} dict={dict} locale={locale} />

      <div className="flex-1">
        <TopBar companyName={companyName} planName={planName} userInitial={userInitial} dict={dict} />
        <main className="mx-auto max-w-6xl px-6 py-8 pb-24 md:pb-8">{children}</main>
      </div>

      <BottomNav activeHref={activeHref} dict={dict} />
    </div>
  );
}
