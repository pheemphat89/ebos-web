import "server-only";
import { getPlan, PLAN_CATALOG } from "@/domain/plans/plan.catalog";
import type { ModuleId, AgentId, DataSourceId, LimitKey } from "@/domain/plans/plan.types";
import {
  MODULE_LABELS,
  AGENT_LABELS,
  DATA_SOURCE_LABELS,
  ALL_MODULE_IDS,
  ALL_AGENT_IDS,
  ALL_DATA_SOURCE_IDS,
} from "@/domain/plans/labels";
import {
  hasModuleAccess,
  hasAgentAccess,
  hasDataSourceAccess,
  remainingSeats,
  cheapestPlanUnlocking,
} from "@/domain/access-control/access-control.service";
import { getCompanyAccessContext } from "./company-access.repository";
import { getCachedFindingsMap } from "@/features/copilot/services/copilot.service";

const LIMIT_KEYS: readonly LimitKey[] = ["brands", "users", "branches"];

export interface ModuleViewModel {
  id: ModuleId;
  label: string;
  unlocked: boolean;
  unlocksOnPlan: string | null;
}

export interface AgentViewModel {
  id: AgentId;
  label: string;
  unlocked: boolean;
  latestFinding: string | null;
  /** null if this advisor has never generated a finding yet. */
  findingGeneratedAt: string | null;
  /** Set when the most recent live refresh failed (e.g. API billing, bad key) — see dashboard/page.tsx. */
  findingError: string | null;
}

export interface LimitViewModel {
  key: LimitKey;
  label: string;
  used: number;
  limit: number;
  remaining: number;
}

export interface DataSourceViewModel {
  id: DataSourceId;
  label: string;
  unlocked: boolean;
}

export interface DashboardViewModel {
  companyId: string;
  companyName: string;
  planName: string;
  planTier: string;
  modules: ModuleViewModel[];
  agents: AgentViewModel[];
  limits: LimitViewModel[];
  dataSources: DataSourceViewModel[];
}

export async function getDashboardViewModel(companyId: string): Promise<DashboardViewModel> {
  const ctx = await getCompanyAccessContext(companyId);
  const plan = getPlan(ctx.planId);
  // A cheap cached-only read — every page in the app reaches this function
  // via requireDashboardSession, and only the /dashboard route itself is
  // allowed to trigger a live Claude call (see its page.tsx). Reading
  // cache here, not calling generateFinding, is what keeps navigating to
  // e.g. /products from silently costing an API call.
  const cachedFindings = await getCachedFindingsMap(companyId);

  const modules: ModuleViewModel[] = ALL_MODULE_IDS.map((id) => {
    const unlocked = hasModuleAccess(ctx.planId, id);
    return {
      id,
      label: MODULE_LABELS[id],
      unlocked,
      unlocksOnPlan: unlocked ? null : PLAN_CATALOG[cheapestPlanUnlocking(id)].name,
    };
  });

  const agents: AgentViewModel[] = ALL_AGENT_IDS.map((id) => {
    const unlocked = hasAgentAccess(ctx.planId, id);
    const cached = unlocked ? cachedFindings.get(id) : undefined;
    return {
      id,
      label: AGENT_LABELS[id],
      unlocked,
      latestFinding: cached?.findingText ?? null,
      findingGeneratedAt: cached?.generatedAt ?? null,
      findingError: null,
    };
  });

  const limits: LimitViewModel[] = LIMIT_KEYS.map((key) => ({
    key,
    label: key.charAt(0).toUpperCase() + key.slice(1),
    used: ctx.usage[key],
    limit: plan.limits[key],
    remaining: remainingSeats(ctx, key),
  }));

  const dataSources: DataSourceViewModel[] = ALL_DATA_SOURCE_IDS.map((id) => ({
    id,
    label: DATA_SOURCE_LABELS[id],
    unlocked: hasDataSourceAccess(ctx.planId, id),
  }));

  return {
    companyId: ctx.companyId,
    companyName: ctx.companyName,
    planName: plan.name,
    planTier: plan.tier,
    modules,
    agents,
    limits,
    dataSources,
  };
}
