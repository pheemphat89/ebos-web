import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { getFindingWithFallback } from "@/features/copilot/services/copilot.service";

/**
 * Server Component by default — no "use client" here. Session, company
 * resolution, and view-model assembly all live in requireDashboardSession
 * / dashboard.service.ts; this file only renders what comes back.
 *
 * This is the ONLY place in the app that calls the live AI Copilot on a
 * page load — every other page reads cached findings via
 * dashboard.service.ts. Regenerating on every dashboard visit was a
 * deliberate choice (always-fresh over cost-controlled); the tradeoff is
 * this route's load time includes N parallel Claude calls, one per
 * unlocked advisor.
 */
export default async function DashboardPage() {
  const { data, userDisplayName } = await requireDashboardSession();

  const unlockedAgents = data.agents.filter((a) => a.unlocked);
  const refreshed = await Promise.all(
    unlockedAgents.map(async (agent) => {
      const result = await getFindingWithFallback(data.companyId, agent.id);
      return { id: agent.id, result };
    })
  );
  const byId = new Map(refreshed.map((r) => [r.id, r.result]));

  const agents = data.agents.map((agent) => {
    const fresh = byId.get(agent.id);
    if (!fresh) return agent;
    return {
      ...agent,
      latestFinding: fresh.findingText,
      findingGeneratedAt: fresh.generatedAt,
      findingError: fresh.isLive ? null : (fresh.error ?? null),
    };
  });

  return (
    <DashboardView
      data={{ ...data, agents }}
      companyName={data.companyName}
      userDisplayName={userDisplayName}
    />
  );
}
