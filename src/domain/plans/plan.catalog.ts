import type { PlanDefinition, PlanId, ModuleId, DataSourceId } from "./plan.types";

const ANT_MODULES: readonly ModuleId[] = ["sales", "purchase", "inventory", "forecast", "marketing"];
const BEE_MODULES: readonly ModuleId[] = [...ANT_MODULES, "crm", "cs_chat", "operations"];
const BEVER_MODULES: readonly ModuleId[] = [...BEE_MODULES, "hr"];

const ANT_SOURCES: readonly DataSourceId[] = ["manual", "csv", "sheets"];
const BEE_SOURCES: readonly DataSourceId[] = [...ANT_SOURCES, "pdf", "pos_api", "edi"];

/**
 * Every plan-gated decision in the app — UI locking, API authorization,
 * pricing page copy — reads from this object. There should never be a
 * second place in the codebase that lists what Bee includes.
 */
export const PLAN_CATALOG: Readonly<Record<PlanId, PlanDefinition>> = {
  ant: {
    id: "ant",
    name: "Ant",
    tier: "Basic",
    modules: ANT_MODULES,
    agents: ["cfo"],
    dataSources: ANT_SOURCES,
    limits: { brands: 1, users: 2, branches: 5 },
  },
  bee: {
    id: "bee",
    name: "Bee",
    tier: "Advance",
    modules: BEE_MODULES,
    agents: ["cfo", "ceo", "cmo", "cdo", "coo"],
    dataSources: BEE_SOURCES,
    limits: { brands: 2, users: 5, branches: 10 },
  },
  bever: {
    id: "bever",
    name: "Bever",
    tier: "Enterprise",
    modules: BEVER_MODULES,
    agents: ["cfo", "ceo", "cmo", "cdo", "coo", "chro", "cto"],
    dataSources: BEE_SOURCES,
    limits: { brands: 5, users: 10, branches: 30 },
  },
} as const;

export function getPlan(planId: PlanId): PlanDefinition {
  const plan = PLAN_CATALOG[planId];
  if (!plan) throw new Error(`Unknown plan: ${planId}`);
  return plan;
}

export const ALL_PLAN_IDS: readonly PlanId[] = ["ant", "bee", "bever"];
