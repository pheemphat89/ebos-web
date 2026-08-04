import { AppShell } from "@/components/layouts/AppShell";
import Dashboard from "@/components/prototype/Dashboard";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function DashboardPage() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("overview")]);
  const today = new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <AppShell title={tr("dashboard", lang)} subtitle={today} lang={lang} role={role}>
      <div>
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">
          {tr("goodMorning", lang)} 👋
        </h2>
        <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
          {lang === "th"
            ? "นี่คือภาพรวมธุรกิจของคุณ"
            : "Here is your business overview"}
        </p>
      </div>
      <Dashboard lang={lang} />
    </AppShell>
  );
}
