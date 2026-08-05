/**
 * Which line of the P&L a cost centre belongs on.
 *
 * Pure — no I/O, no `server-only`. The grid recomputes subtotals in the
 * browser as somebody types a budget, and it has to reach the same answer
 * the server reached, so the classification cannot live behind a service.
 */

export const PNL_GROUPS = [
  "revenue",
  "cogs",
  "marketing",
  "operation",
  "warehouse",
  "depreciation",
  "finance",
  "tax",
] as const;

export type PnlGroup = (typeof PNL_GROUPS)[number];

export interface Bilingual {
  en: string;
  th: string;
}

export const GROUP_LABEL: Record<PnlGroup, Bilingual> = {
  revenue: { en: "Revenue", th: "รายได้" },
  cogs: { en: "Cost of Goods Sold", th: "ต้นทุนขาย" },
  marketing: { en: "Marketing Expense", th: "ค่าใช้จ่ายการตลาด" },
  operation: { en: "Operation Expense", th: "ค่าใช้จ่ายดำเนินงาน" },
  warehouse: { en: "Warehouse Expense", th: "ค่าใช้จ่ายคลังสินค้า" },
  depreciation: { en: "Depreciation & Amortisation", th: "ค่าเสื่อมราคาและค่าตัดจำหน่าย" },
  finance: { en: "Interest & Finance Cost", th: "ดอกเบี้ยและค่าธรรมเนียมทางการเงิน" },
  tax: { en: "Corporate Income Tax", th: "ภาษีเงินได้นิติบุคคล" },
};

/** The three that sit between gross profit and EBITDA. */
export const OPERATING_GROUPS: readonly PnlGroup[] = ["marketing", "operation", "warehouse"];

/** The three that bridge EBITDA down to net profit. */
export const BELOW_EBITDA_GROUPS: readonly PnlGroup[] = ["depreciation", "finance", "tax"];

function isGroup(value: unknown): value is PnlGroup {
  return typeof value === "string" && (PNL_GROUPS as readonly string[]).includes(value);
}

/**
 * The default classification, by cost centre code.
 *
 * schema-06-pnl.sql writes exactly this into `cost_centers.pnl_group`, and
 * once it has, the stored value is what the report uses — including for
 * cost centres somebody has since re-pointed. This map is what keeps the
 * page working BEFORE that file is run, which matters because it is the
 * difference between a P&L that renders on a schema-01 database and a P&L
 * that shows every cost as unclassified until a migration is applied.
 */
const GROUP_BY_CODE: Record<string, PnlGroup> = {
  "CC-R-ONL": "revenue",
  "CC-R-RTL": "revenue",
  "CC-R-WSL": "revenue",

  "CC-E-COGS": "cogs",

  "CC-E-MKT": "marketing",
  "CC-E-MKT-AD": "marketing",
  "CC-E-MKT-PRM": "marketing",
  "CC-E-MKT-AGY": "marketing",
  "CC-E-MKT-COM": "marketing",

  "CC-E-PERS": "operation",
  "CC-E-RENT": "operation",
  "CC-E-ADM": "operation",
  "CC-E-OPS-SW": "operation",
  "CC-E-OPS-CMS": "operation",
  "CC-E-OPS-PAY": "operation",
  "CC-E-OPS-EQP": "operation",

  "CC-E-LOG": "warehouse",
  "CC-E-WH-WHS": "warehouse",
  "CC-E-WH-STG": "warehouse",
  "CC-E-WH-FUL": "warehouse",
  "CC-E-WH-LMD": "warehouse",
  "CC-E-WH-TRN": "warehouse",

  "CC-E-DEP": "depreciation",
  "CC-E-FIN": "finance",
  "CC-E-TAX": "tax",
};

/**
 * Family prefixes, so a cost centre added later inherits its group.
 *
 * Someone adding CC-E-WH-RTN for warehouse returns should not have to
 * touch this file for the line to land in the right place — and if they
 * only add the row without running an update on pnl_group, the prefix is
 * what stops it silently appearing under Operation.
 */
const GROUP_BY_PREFIX: [string, PnlGroup][] = [
  ["CC-E-MKT-", "marketing"],
  ["CC-E-OPS-", "operation"],
  ["CC-E-WH-", "warehouse"],
  ["CC-R-", "revenue"],
];

/**
 * Stored value first, then the code, then the kind.
 *
 * The last fallback puts an unrecognised expense in `operation` rather
 * than `cogs`: an unclassified cost that lands above the gross profit
 * line makes margin look worse, an unclassified cost that lands in COGS
 * makes it look better. Of the two ways to be wrong, only one of them
 * flatters the business.
 */
export function groupOf(
  code: string,
  kind: "revenue" | "expense",
  stored?: string | null
): PnlGroup {
  if (isGroup(stored)) return stored;

  const byCode = GROUP_BY_CODE[code];
  if (byCode) return byCode;

  const byPrefix = GROUP_BY_PREFIX.find(([prefix]) => code.startsWith(prefix));
  if (byPrefix) return byPrefix[1];

  return kind === "revenue" ? "revenue" : "operation";
}

/**
 * Sales channel to revenue cost centre.
 *
 * Sales orders carry a channel string ("Shopee", "Retail Store"), and the
 * plan carries cost centres — so actual and budget can only share a row if
 * something maps one onto the other. That mapping lives here, in one
 * place, rather than being spread across the service.
 *
 * A wrong entry here moves revenue between the three detail rows. It can
 * NEVER change total revenue, gross profit, EBITDA, net profit or any
 * percentage, because every one of those sums the whole group first. That
 * is deliberate: the split is a convenience, and no headline figure is
 * allowed to depend on a lookup table of channel names.
 */
const CHANNEL_COST_CENTER: Record<string, string> = {
  "Retail Store": "CC-R-RTL",
  Retail: "CC-R-RTL",
  Wholesale: "CC-R-WSL",
  Dealer: "CC-R-WSL",
  B2B: "CC-R-WSL",
};

export const DEFAULT_REVENUE_COST_CENTER = "CC-R-ONL";

/** Unknown channels count as online, which is where new channels start. */
export function revenueCostCenterFor(channel: string): string {
  return CHANNEL_COST_CENTER[channel.trim()] ?? DEFAULT_REVENUE_COST_CENTER;
}
