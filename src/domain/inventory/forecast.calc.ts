/**
 * Domain layer: pure demand-forecasting math, zero framework/DB
 * dependencies. Simple moving average over trailing fulfilled-sales
 * months — deliberately not a seasonality/trend model; the goal is a
 * usable reorder signal from day one, not forecasting sophistication.
 */

export interface ProductForecast {
  readonly avgMonthlyDemand: number;
  readonly stockOnHand: number;
  readonly monthsOfStockRemaining: number | null;
  readonly needsReorder: boolean;
}

/**
 * @param monthlyQuantities Units sold per of the last N months (any order),
 *   e.g. [12, 18, 15] for a 3-month window. Empty array = no sales history.
 * @param stockOnHand Current quantity in inventory.
 * @param reorderThresholdMonths Flag for reorder when remaining stock would
 *   last fewer months than this at the average demand rate.
 */
export function forecastProduct(
  monthlyQuantities: readonly number[],
  stockOnHand: number,
  reorderThresholdMonths = 1
): ProductForecast {
  const avgMonthlyDemand =
    monthlyQuantities.length === 0
      ? 0
      : monthlyQuantities.reduce((sum, q) => sum + q, 0) / monthlyQuantities.length;

  const monthsOfStockRemaining = avgMonthlyDemand > 0 ? stockOnHand / avgMonthlyDemand : null;

  const needsReorder =
    avgMonthlyDemand > 0
      ? monthsOfStockRemaining !== null && monthsOfStockRemaining < reorderThresholdMonths
      : false;

  return { avgMonthlyDemand, stockOnHand, monthsOfStockRemaining, needsReorder };
}
