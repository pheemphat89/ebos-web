/**
 * Domain layer: pure marketing math, zero framework/DB dependencies.
 */

/** Return on ad spend as a multiple (3.4 means 3.4x), or null if spend is 0. */
export function roas(attributedRevenue: number, spend: number): number | null {
  if (spend <= 0) return null;
  return attributedRevenue / spend;
}

/** Spend remaining against budget; negative means over budget. */
export function budgetRemaining(budget: number, spend: number): number {
  return budget - spend;
}
