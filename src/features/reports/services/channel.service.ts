import "server-only";
import { createClient } from "@/lib/supabase/server";
import { calcOrderTotals } from "@/domain/sales/vat.calc";

export interface ChannelPerformanceRow {
  channel: string;
  orders: number;
  units: number;
  /** Before any discount, inc-VAT — the list value of what went out the door. */
  grossIncVat: number;
  discountIncVat: number;
  shippingIncVat: number;
  /** Revenue on the same basis as cost. */
  revenueExVat: number;
  /** Average order value, ex-VAT. */
  aovExVat: number;
  /** Discount as a share of gross — how much margin each channel costs to sell through. */
  discountRate: number;
  /** Share of total ex-VAT revenue. */
  revenueShare: number;
}

/**
 * Revenue and discount load per sales channel, from fulfilled orders.
 *
 * Computed at ORDER granularity so order-level discounts and shipping are
 * included exactly once — they belong to an order, and an order belongs to
 * exactly one channel, so no apportioning is needed or invented.
 *
 * Orders with no channel recorded are grouped under an explicit
 * "unattributed" bucket rather than dropped: silently excluding them would
 * make the channel totals disagree with total revenue for no visible reason.
 */
export async function getChannelPerformance(companyId: string): Promise<ChannelPerformanceRow[]> {
  const supabase = await createClient();

  const { data: orders, error: ordersError } = await supabase
    .from("sales_orders")
    .select(
      "id, channel, shipping_charge_incvat, coupon_discount_incvat, platform_discount_incvat, member_discount_incvat, point_discount_incvat"
    )
    .eq("company_id", companyId)
    .eq("status", "fulfilled");
  if (ordersError) throw new Error(`Could not load sales orders: ${ordersError.message}`);
  if ((orders ?? []).length === 0) return [];

  const orderIds = (orders ?? []).map((o) => o.id);
  const { data: lines, error: linesError } = await supabase
    .from("sales_order_lines")
    .select("sales_order_id, quantity, unit_price_incvat, product_discount_incvat")
    .in("sales_order_id", orderIds);
  if (linesError) throw new Error(`Could not load sales order lines: ${linesError.message}`);

  const linesByOrder = new Map<string, { amountsIncVat: number[]; productDiscount: number; units: number }>();
  for (const line of lines ?? []) {
    const entry = linesByOrder.get(line.sales_order_id) ?? { amountsIncVat: [], productDiscount: 0, units: 0 };
    entry.amountsIncVat.push(line.quantity * line.unit_price_incvat);
    entry.productDiscount += line.product_discount_incvat;
    entry.units += line.quantity;
    linesByOrder.set(line.sales_order_id, entry);
  }

  const byChannel = new Map<string, ChannelPerformanceRow>();
  for (const order of orders ?? []) {
    const entry = linesByOrder.get(order.id) ?? { amountsIncVat: [], productDiscount: 0, units: 0 };
    const totals = calcOrderTotals({
      lineAmountsIncVat: entry.amountsIncVat,
      productDiscountIncVat: entry.productDiscount,
      couponDiscountIncVat: order.coupon_discount_incvat,
      platformDiscountIncVat: order.platform_discount_incvat,
      memberDiscountIncVat: order.member_discount_incvat,
      pointDiscountIncVat: order.point_discount_incvat,
      shippingChargeIncVat: order.shipping_charge_incvat,
    });

    const key = order.channel?.trim() || "—";
    const row =
      byChannel.get(key) ??
      ({
        channel: key,
        orders: 0,
        units: 0,
        grossIncVat: 0,
        discountIncVat: 0,
        shippingIncVat: 0,
        revenueExVat: 0,
        aovExVat: 0,
        discountRate: 0,
        revenueShare: 0,
      } satisfies ChannelPerformanceRow);

    row.orders += 1;
    row.units += entry.units;
    row.grossIncVat += totals.grossIncVat;
    row.discountIncVat += totals.productDiscountIncVat + totals.orderDiscountIncVat;
    row.shippingIncVat += totals.shippingIncVat;
    row.revenueExVat += totals.subtotalExVat;
    byChannel.set(key, row);
  }

  const totalRevenue = [...byChannel.values()].reduce((sum, r) => sum + r.revenueExVat, 0);

  return [...byChannel.values()]
    .map((r) => ({
      ...r,
      aovExVat: r.orders > 0 ? r.revenueExVat / r.orders : 0,
      discountRate: r.grossIncVat > 0 ? r.discountIncVat / r.grossIncVat : 0,
      revenueShare: totalRevenue > 0 ? r.revenueExVat / totalRevenue : 0,
    }))
    .sort((a, b) => b.revenueExVat - a.revenueExVat);
}
