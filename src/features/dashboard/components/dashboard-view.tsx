import { AppShell } from "./app-shell";
import { KpiCard } from "./kpi-card";
import { AgentCard } from "./agent-card";
import { ModuleGrid } from "./module-grid";
import { getDictionary } from "@/lib/i18n/locale";
import type { DashboardViewModel } from "../services/dashboard.service";

interface DashboardViewProps {
  data: DashboardViewModel;
  companyName: string;
  userDisplayName: string;
}

export async function DashboardView({ data, companyName, userDisplayName }: DashboardViewProps) {
  const dict = await getDictionary();
  const unlockedAgents = data.agents.filter((a) => a.unlocked);
  const firstName = userDisplayName.split(" ")[0] ?? userDisplayName;

  // Placeholder KPI figures until the finance/analytics module (separate
  // feature, not yet built) supplies real revenue/margin/cash/ROAS numbers.
  const placeholderKpis = [
    { label: dict.dashboard.revenue, value: "฿1.84M", delta: { direction: "up" as const, text: "6.2% MoM" } },
    { label: dict.dashboard.grossMargin, value: "41.3%", delta: { direction: "down" as const, text: "1.1 pt" } },
    { label: dict.dashboard.cashOnHand, value: "฿612K", delta: { direction: "up" as const, text: "12 days runway" } },
    { label: dict.dashboard.roas, value: "3.4x", delta: { direction: "down" as const, text: "0.3x" } },
  ];

  return (
    <AppShell
      modules={data.modules}
      companyName={companyName}
      planName={data.planName}
      userInitial={firstName[0] ?? "?"}
      activeHref="/dashboard"
    >
      <div className="mb-8">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {dict.dashboard.goodMorning}, {firstName}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{dict.dashboard.subtitle}</p>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">{dict.dashboard.thisMonth}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {placeholderKpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </section>

      <section id="board" className="mb-8 scroll-mt-6">
        <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">{dict.dashboard.boardSays}</h2>
        {unlockedAgents.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)]">{dict.dashboard.noAdvisors}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {unlockedAgents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} dict={dict} />
            ))}
          </div>
        )}
      </section>

      <section id="modules" className="scroll-mt-6">
        <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">{dict.dashboard.yourModules}</h2>
        <ModuleGrid modules={data.modules} />
      </section>
    </AppShell>
  );
}
