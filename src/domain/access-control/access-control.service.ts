import { getPlan, ALL_PLAN_IDS } from "../plans/plan.catalog";
import type {
  ModuleId,
  AgentId,
  DataSourceId,
  LimitKey,
  PlanId,
  CompanyAccessContext,
} from "../plans/plan.types";

export class AccessDeniedError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export class LimitExceededError extends Error {
  constructor(
    public readonly limitKey: LimitKey,
    public readonly limit: number,
    public readonly attempted: number
  ) {
    super(`${limitKey} limit exceeded: plan allows ${limit}, attempted ${attempted}`);
    this.name = "LimitExceededError";
  }
}

export function hasModuleAccess(planId: PlanId, moduleId: ModuleId): boolean {
  return getPlan(planId).modules.includes(moduleId);
}

export function hasAgentAccess(planId: PlanId, agentId: AgentId): boolean {
  return getPlan(planId).agents.includes(agentId);
}

export function hasDataSourceAccess(planId: PlanId, sourceId: DataSourceId): boolean {
  return getPlan(planId).dataSources.includes(sourceId);
}

export function assertModuleAccess(ctx: CompanyAccessContext, moduleId: ModuleId): void {
  if (!hasModuleAccess(ctx.planId, moduleId)) {
    throw new AccessDeniedError(
      `Module "${moduleId}" is not included in the ${getPlan(ctx.planId).name} plan.`,
      "MODULE_NOT_IN_PLAN"
    );
  }
}

export function assertAgentAccess(ctx: CompanyAccessContext, agentId: AgentId): void {
  if (!hasAgentAccess(ctx.planId, agentId)) {
    throw new AccessDeniedError(
      `Advisor "${agentId.toUpperCase()}" is not included in the ${getPlan(ctx.planId).name} plan.`,
      "AGENT_NOT_IN_PLAN"
    );
  }
}

export function assertWithinLimit(ctx: CompanyAccessContext, key: LimitKey): void {
  const plan = getPlan(ctx.planId);
  const limit = plan.limits[key];
  const current = ctx.usage[key];
  if (current >= limit) {
    throw new LimitExceededError(key, limit, current + 1);
  }
}

export function remainingSeats(ctx: CompanyAccessContext, key: LimitKey): number {
  const plan = getPlan(ctx.planId);
  return Math.max(0, plan.limits[key] - ctx.usage[key]);
}

/** Cheapest plan that unlocks a given module — drives "Upgrade to Bever" badges. */
export function cheapestPlanUnlocking(moduleId: ModuleId): PlanId {
  for (const id of ALL_PLAN_IDS) {
    if (hasModuleAccess(id, moduleId)) return id;
  }
  throw new Error(`No plan includes module "${moduleId}"`);
}
