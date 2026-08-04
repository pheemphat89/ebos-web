import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { logoutAction } from "@/features/auth/actions/logout.action";
import { changePlanAction } from "@/features/settings/actions/change-plan.action";
import { PLAN_CATALOG, ALL_PLAN_IDS } from "@/domain/plans/plan.catalog";
import { getDictionary, getLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

const PLAN_EMOJI: Record<string, string> = { ant: "🐜", bee: "🐝", bever: "🦫" };

export default async function SettingsPage() {
  const { data, userEmail } = await requireDashboardSession();
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/settings"
    >
      <h1 className="mb-8 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        {dict.settings.title}
      </h1>

      <Card className="mb-4 p-5">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
          {dict.settings.language}
        </div>
        <LocaleSwitcher current={locale} labels={{ switchTo: dict.settings.switchTo, current: dict.settings.current }} />
      </Card>

      <Card className="mb-4 p-5">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
          {dict.settings.company}
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
          {data.companyName}
          <Badge variant="brand">{data.planName.toUpperCase()}</Badge>
        </div>
      </Card>

      <Card id="plan" className="mb-4 scroll-mt-6 p-5">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
          {dict.settings.plan}
        </div>
        <p className="mb-4 text-xs text-[var(--color-ink-muted)]">{dict.settings.planSwitchNote}</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {ALL_PLAN_IDS.map((planId) => {
            const plan = PLAN_CATALOG[planId];
            const isCurrent = plan.name === data.planName;
            return (
              <div
                key={planId}
                className={cn(
                  "flex flex-col gap-2 rounded-[var(--radius-md)] border p-4",
                  isCurrent ? "border-[var(--color-brand)] bg-[var(--color-brand-subtle)]/40" : "border-[var(--color-border)]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[var(--color-ink)]">
                    {PLAN_EMOJI[planId]} {plan.name}
                  </span>
                  {isCurrent && <Badge variant="brand">{dict.settings.current.toUpperCase()}</Badge>}
                </div>
                <div className="text-xs text-[var(--color-ink-muted)]">{plan.tier}</div>
                <ul className="flex flex-col gap-1 text-xs text-[var(--color-ink-muted)]">
                  <li>
                    {plan.modules.length} {dict.settings.modulesIncluded}
                  </li>
                  <li>
                    {plan.agents.length} {dict.settings.advisorsIncluded} — {plan.agents.map((a) => a.toUpperCase()).join(", ")}
                  </li>
                  <li>
                    {plan.limits.brands} brand{plan.limits.brands === 1 ? "" : "s"} · {plan.limits.users} users ·{" "}
                    {plan.limits.branches} branches
                  </li>
                </ul>
                {!isCurrent && (
                  <form action={changePlanAction} className="mt-auto pt-2">
                    <input type="hidden" name="plan_id" value={planId} />
                    <Button type="submit" variant="outline" size="sm" className="w-full">
                      {dict.settings.switchTo} {plan.name}
                    </Button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mb-4 p-5">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
          {dict.settings.planUsage}
        </div>
        <div className="mb-4 text-sm text-[var(--color-ink)]">
          {data.planName} <span className="text-[var(--color-ink-muted)]">({data.planTier})</span> —{" "}
          {data.modules.filter((m) => m.unlocked).length} of {data.modules.length} {dict.settings.modulesIncluded},{" "}
          {data.agents.filter((a) => a.unlocked).length} of {data.agents.length} {dict.settings.advisorsIncluded}.
        </div>
        <div className="flex flex-col gap-3">
          {data.limits.map((limit) => {
            const pct = limit.limit > 0 ? Math.min(100, (limit.used / limit.limit) * 100) : 0;
            return (
              <div key={limit.key}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-[var(--color-ink)]">{limit.label}</span>
                  <span className="text-[var(--color-ink-muted)]">
                    {limit.used} of {limit.limit} used
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-canvas-subtle)]">
                  <div
                    className={
                      pct >= 100
                        ? "h-full rounded-full bg-[var(--color-danger)]"
                        : pct >= 80
                          ? "h-full rounded-full bg-[var(--color-warning)]"
                          : "h-full rounded-full bg-[var(--color-brand)]"
                    }
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
          {dict.settings.signedInAs}
        </div>
        <div className="text-sm text-[var(--color-ink)]">{userEmail}</div>
      </Card>

      <form action={logoutAction}>
        <Button type="submit" variant="outline">
          {dict.settings.logOut}
        </Button>
      </form>
    </AppShell>
  );
}
