import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getStockLevels } from "@/features/inventory/services/inventory.repository";
import { forecastProduct } from "@/domain/inventory/forecast.calc";
import type { ProductForecast } from "@/domain/inventory/forecast.calc";

export interface ProductForecastRow extends ProductForecast {
  productId: string;
  sku: string;
  productName: string;
}

const FORECAST_WINDOW_MONTHS = 3;

function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // "YYYY-MM"
}

/**
 * Read-only projection: trailing 3-month average of fulfilled sales,
 * compared against current stock (see domain/inventory/forecast.calc.ts
 * for the actual math — this is purely data assembly). No write path;
 * "forecast" here means a computed view, not a stored table.
 */
export async function getForecastViewModel(companyId: string): Promise<ProductForecastRow[]> {
  const supabase = await createClient();

  const windowStart = new Date();
  windowStart.setMonth(windowStart.getMonth() - FORECAST_WINDOW_MONTHS);
  const windowStartStr = windowStart.toISOString().slice(0, 10);

  const [{ data: products, error: productsError }, { data: fulfilledOrders, error: ordersError }, stockLevels] =
    await Promise.all([
      supabase.from("products").select("id, sku, name").eq("company_id", companyId).eq("status", "active"),
      supabase
        .from("sales_orders")
        .select("id, order_date")
        .eq("company_id", companyId)
        .eq("status", "fulfilled")
        .gte("order_date", windowStartStr),
      getStockLevels(companyId),
    ]);

  if (productsError) throw new Error(`Could not load products for forecast: ${productsError.message}`);
  if (ordersError) throw new Error(`Could not load sales history: ${ordersError.message}`);

  const orderMonthById = new Map((fulfilledOrders ?? []).map((o) => [o.id, monthKey(o.order_date)]));
  const orderIds = (fulfilledOrders ?? []).map((o) => o.id);

  const { data: lines, error: linesError } = orderIds.length
    ? await supabase
        .from("sales_order_lines")
        .select("sales_order_id, product_id, quantity")
        .in("sales_order_id", orderIds)
    : { data: [], error: null };
  if (linesError) throw new Error(`Could not load sales history lines: ${linesError.message}`);

  // product_id -> month -> total quantity sold that month
  const monthlyQtyByProduct = new Map<string, Map<string, number>>();
  for (const line of lines ?? []) {
    const month = orderMonthById.get(line.sales_order_id);
    if (!month) continue;
    const byMonth = monthlyQtyByProduct.get(line.product_id) ?? new Map<string, number>();
    byMonth.set(month, (byMonth.get(month) ?? 0) + line.quantity);
    monthlyQtyByProduct.set(line.product_id, byMonth);
  }

  return (products ?? [])
    .map((p) => {
      const monthlyQuantities = [...(monthlyQtyByProduct.get(p.id)?.values() ?? [])];
      const stockOnHand = stockLevels.get(p.id) ?? 0;
      return {
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        ...forecastProduct(monthlyQuantities, stockOnHand),
      };
    })
    .sort((a, b) => {
      if (a.needsReorder !== b.needsReorder) return a.needsReorder ? -1 : 1;
      return b.avgMonthlyDemand - a.avgMonthlyDemand;
    });
}
