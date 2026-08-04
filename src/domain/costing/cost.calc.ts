/**
 * Domain layer: pure costing math, zero framework/DB dependencies —
 * same rule as domain/plans. This is the Cost Engine's core (PRD Phase E):
 * landed cost aggregation and margin, testable with plain function calls.
 */

export interface CostComponents {
  readonly purchaseCost: number;
  readonly freightCost: number;
  readonly dutyCost: number;
  readonly handlingCost: number;
  readonly overheadCost: number;
}

/** Total cost to get one unit on the shelf. */
export function landedCost(c: CostComponents): number {
  return c.purchaseCost + c.freightCost + c.dutyCost + c.handlingCost + c.overheadCost;
}

/**
 * Gross margin as a percentage of selling price, or null when it can't
 * be computed (no price / zero price). Callers render null as "—" rather
 * than a misleading 0%.
 */
export function marginPct(sellingPrice: number | null, landed: number): number | null {
  if (sellingPrice === null || sellingPrice <= 0) return null;
  return ((sellingPrice - landed) / sellingPrice) * 100;
}

/** Profit per unit in currency terms, or null when price is unknown. */
export function unitProfit(sellingPrice: number | null, landed: number): number | null {
  if (sellingPrice === null) return null;
  return sellingPrice - landed;
}
