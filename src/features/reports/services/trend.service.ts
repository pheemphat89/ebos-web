import "server-only";
import { createClient } from "@/lib/supabase/server";
import { calcOrderTotals } from "@/domain/sales/vat.calc";

export interface MonthlyRevenue {
  month: string; // "YYYY-MM"
  revenueExVat: number;
}

const TREND_MONTHS = 6;

/** Revenue (ex-VAT) per month over the trailing window, from fulfilled sales orders. */
export async function getRevenueTrend(companyId: string): Promise<MonthlyRevenue[]> {
  const supabase = await createClient();

  const windowStart = new Date();
  windowStart.setMonth(windowStart.getMonth() - (TREND_MONTHS - 1));
  windowStart.setDate(1);
  const windowStartStr = windowStart.toISOString().slice(0, 10);

  const { data: orders, error: ordersError } = await supabase
    .from("sales_orders")
    .select(
      "id, order_date, shipping_charge_incvat, coupon_discount_incvat, platform_discount_incvat, member_discount_incvat, point_discount_incvat"
    )
    .eq("company_id", companyId)
    .eq("status", "fulfilled")
    .gte("order_date", windowStartStr);
  if (ordersError) throw new Error(`Could not load sales orders: ${ordersError.message}`);

  const orderIds = (orders ?? []).map((o) => o.id);

  const { data: lines, error: linesError } = orderIds.length
    ? await supabase
        .from("sales_order_lines")
        .select("sales_order_id, quantity, unit_price_incvat, product_discount_incvat")
        .in("sales_order_id", orderIds)
    : { data: [], error: null };
  if (linesError) throw new Error(`Could not load sales order lines: ${linesError.message}`);

  const linesByOrder = new Map<string, { amountsIncVat: number[]; productDiscount: number }>();
  for (const line of lines ?? []) {
    const entry = linesByOrder.get(line.sales_order_id) ?? { amountsIncVat: [], productDiscount: 0 };
    entry.amountsIncVat.push(line.quantity * line.unit_price_incvat);
    entry.productDiscount += line.product_discount_incvat;
    linesByOrder.set(line.sales_order_id, entry);
  }

  // Company-wide revenue, so unlike Product Performance this DOES include
  // order-level discounts and shipping — at order granularity they belong
  // to exactly one order and need no apportioning.
  const revenueByMonth = new Map<string, number>();
  for (const order of orders ?? []) {
    const entry = linesByOrder.get(order.id) ?? { amountsIncVat: [], productDiscount: 0 };
    const totals = calcOrderTotals({
      lineAmountsIncVat: entry.amountsIncVat,
      productDiscountIncVat: entry.productDiscount,
      couponDiscountIncVat: order.coupon_discount_incvat,
      platformDiscountIncVat: order.platform_discount_incvat,
      memberDiscountIncVat: order.member_discount_incvat,
      pointDiscountIncVat: order.point_discount_incvat,
      shippingChargeIncVat: order.shipping_charge_incvat,
    });
    const month = order.order_date.slice(0, 7);
    revenueByMonth.set(month, (revenueByMonth.get(month) ?? 0) + totals.subtotalExVat);
  }

  const months: MonthlyRevenue[] = [];
  const cursor = new Date(windowStart);
  for (let i = 0; i < TREND_MONTHS; i++) {
    const key = cursor.toISOString().slice(0, 7);
    months.push({ month: key, revenueExVat: revenueByMonth.get(key) ?? 0 });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}
