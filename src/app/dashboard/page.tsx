import { AppShell } from "@/components/layouts/AppShell";
import OwnerDashboard from "@/components/dashboard/OwnerDashboard";
import { getDashboardData } from "@/features/dashboard/services/dashboard.service";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" ? single : undefined;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const [lang, role] = await Promise.all([getLang(), requireGroup("overview")]);

  // Parse date filters from URL
  const fromDate = one(params, "from");
  const toDate = one(params, "to");

  // Calculate MTD if no dates provided
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];

  const effectiveFromDate = fromDate || firstOfMonth;
  const effectiveToDate = toDate || today;

  // Fetch dashboard data
  const data = await getDashboardData(effectiveFromDate, effectiveToDate);

  const todayFormatted = new Intl.DateTimeFormat(
    lang === "th" ? "th-TH" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(new Date());

  return (
    <AppShell
      title={tr("dashboard", lang)}
      subtitle={todayFormatted}
      lang={lang}
      role={role}
    >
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
      <OwnerDashboard
        data={data}
        lang={lang}
        fromDate={effectiveFromDate}
        toDate={effectiveToDate}
        isMtd={!fromDate && !toDate}
      />
    </AppShell>
  );
}
