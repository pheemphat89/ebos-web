import type { ModuleId, AgentId, DataSourceId } from "./plan.types";

/**
 * Display labels for module/agent ids. Pure data, no I/O — lives in the
 * domain layer so both the dashboard feature and any future feature
 * (module detail pages, agent detail pages, marketing copy) can read the
 * same names without importing across feature boundaries.
 */
export const MODULE_LABELS: Record<ModuleId, string> = {
  sales: "Sales & forecast",
  purchase: "Purchasing",
  inventory: "Inventory & warehouse",
  forecast: "Forecast",
  marketing: "Marketing & ads",
  crm: "CRM",
  cs_chat: "Customer service chat",
  operations: "Operations efficiency",
  hr: "People & HR",
};

export const AGENT_LABELS: Record<AgentId, string> = {
  cfo: "CFO",
  ceo: "CEO",
  cmo: "CMO",
  cdo: "CDO",
  coo: "COO",
  chro: "CHRO",
  cto: "CTO",
};

export const AGENT_DOMAIN_LABELS: Record<AgentId, string> = {
  cfo: "Finance",
  ceo: "Strategy",
  cmo: "Marketing",
  coo: "Operations",
  cdo: "Data",
  chro: "People",
  cto: "Tech & security",
};

export const ALL_MODULE_IDS: readonly ModuleId[] = [
  "sales", "purchase", "inventory", "forecast", "marketing",
  "crm", "cs_chat", "operations", "hr",
];

export const ALL_AGENT_IDS: readonly AgentId[] = ["cfo", "ceo", "cmo", "cdo", "coo", "chro", "cto"];

export const ALL_DATA_SOURCE_IDS: readonly DataSourceId[] = ["manual", "csv", "sheets", "pdf", "pos_api", "edi"];

export const DATA_SOURCE_LABELS: Record<DataSourceId, string> = {
  manual: "Manual entry",
  csv: "Excel / CSV upload",
  sheets: "Google Sheets",
  pdf: "PDF import",
  pos_api: "POS integration",
  edi: "EDI",
};
