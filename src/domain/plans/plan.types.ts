/**
 * Domain layer: pure types and business rules, zero framework or DB
 * dependencies. Nothing in this file imports Next.js, React, or Supabase —
 * that's what makes it unit-testable in isolation and safe to import from
 * both server code and, later, a mobile client if EBOS ever needs one.
 */

export type PlanId = "ant" | "bee" | "bever";

export type ModuleId =
  | "sales"
  | "purchase"
  | "inventory"
  | "forecast"
  | "marketing"
  | "crm"
  | "cs_chat"
  | "operations"
  | "hr";

export type AgentId = "cfo" | "ceo" | "cmo" | "cdo" | "coo" | "chro" | "cto";

export type DataSourceId = "manual" | "csv" | "sheets" | "pdf" | "pos_api" | "edi";

export type LimitKey = "brands" | "users" | "branches";

export interface PlanDefinition {
  readonly id: PlanId;
  readonly name: string;
  readonly tier: "Basic" | "Advance" | "Enterprise";
  readonly modules: readonly ModuleId[];
  readonly agents: readonly AgentId[];
  readonly dataSources: readonly DataSourceId[];
  readonly limits: Readonly<Record<LimitKey, number>>;
}

export interface UsageSnapshot {
  readonly brands: number;
  readonly users: number;
  readonly branches: number;
}

export interface CompanyAccessContext {
  readonly companyId: string;
  readonly companyName: string;
  readonly planId: PlanId;
  readonly usage: UsageSnapshot;
}
