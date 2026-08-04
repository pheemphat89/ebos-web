import "server-only";
import { createClient } from "@/lib/supabase/server";
import { calcOrderTotals } from "@/domain/sales/vat.calc";
import { scoreRfm, type RfmScoredCustomer } from "@/domain/analytics/rfm.calc";

export interface RfmReport {
  customers: RfmScoredCustomer[];
  /** Fulfilled orders with no identified customer — they cannot be scored, and pretending otherwise would distort every segment. */
  unattributedOrders: number;
  unattributedRevenueExVat: number;
}

/**
 * RFM over identified customers only.
 *
 * A sale without a Member ID has no customer to attribute recency or
 * frequency to, so those orders are counted and reported separately rather
 * than folded in as one anonymous mega-customer or quietly dropped — either
 * would misstate the segments. Seeing how much revenue is unattributed is
 * itself the useful signal: it says how much of the book RFM can actually
 * speak for.
 */
export async function getRfmReport(companyId: string): Promise<RfmReport> {
  const supabase = await createClient();

  const { data: orders, error: ordersError } = await supabase
    .from("sales_orders")
    .select(
      "id, customer_id, order_date, shipping_charge_incvat, coupon_discount_incvat, platform_discount_incvat, member_discount_incvat, point_discount_incvat"
    )
    .eq("company_id", companyId)
    .eq("status", "fulfilled");
  if (ordersError) throw new Error(`Could not load sales orders: ${ordersError.message}`);
  if ((orders ?? []).length === 0) {
    return { customers: [], unattributedOrders: 0, unattributedRevenueExVat: 0 };
  }

  const orderIds = (orders ?? []).map((o) => o.id);
  const { data: lines, error: linesError } = await supabase
    .from("sales_order_lines")
    .select("sales_order_id, quantity, unit_price_incvat, product_discount_incvat")
    .in("sales_order_id", orderIds);
  if (linesError) throw new Error(`Could not load sales order lines: ${linesError.message}`);

  const linesByOrder = new Map<string, { amountsIncVat: number[]; productDiscount: number }>();
  for (const line of lines ?? []) {
    const entry = linesByOrder.get(line.sales_order_id) ?? { amountsIncVat: [], productDiscount: 0 };
    entry.amountsIncVat.push(line.quantity * line.unit_price_incvat);
    entry.productDiscount += line.product_discount_incvat;
    linesByOrder.set(line.sales_order_id, entry);
  }

  const revenueOf = (order: (typeof orders)[number]): number => {
    const entry = linesByOrder.get(order.id) ?? { amountsIncVat: [], productDiscount: 0 };
    return calcOrderTotals({
      lineAmountsIncVat: entry.amountsIncVat,
      productDiscountIncVat: entry.productDiscount,
      couponDiscountIncVat: order.coupon_discount_incvat,
      platformDiscountIncVat: order.platform_discount_incvat,
      memberDiscountIncVat: order.member_discount_incvat,
      pointDiscountIncVat: order.point_discount_incvat,
      shippingChargeIncVat: order.shipping_charge_incvat,
    }).subtotalExVat;
  };

  const aggregates = new Map<string, { lastOrderDate: string; orderCount: number; monetaryExVat: number }>();
  let unattributedOrders = 0;
  let unattributedRevenueExVat = 0;

  for (const order of orders ?? []) {
    const revenue = revenueOf(order);
    if (!order.customer_id) {
      unattributedOrders += 1;
      unattributedRevenueExVat += revenue;
      continue;
    }
    const entry = aggregates.get(order.customer_id) ?? {
      lastOrderDate: order.order_date,
      orderCount: 0,
      monetaryExVat: 0,
    };
    entry.orderCount += 1;
    entry.monetaryExVat += revenue;
    if (order.order_date > entry.lastOrderDate) entry.lastOrderDate = order.order_date;
    aggregates.set(order.customer_id, entry);
  }

  if (aggregates.size === 0) {
    return { customers: [], unattributedOrders, unattributedRevenueExVat };
  }

  const customerIds = [...aggregates.keys()];
  const { data: customers, error: customersError } = await supabase
    .from("customers")
    .select("id, member_id, name")
    .eq("company_id", companyId)
    .in("id", customerIds);
  if (customersError) throw new Error(`Could not load customers: ${customersError.message}`);

  const customerById = new Map((customers ?? []).map((c) => [c.id, c]));

  const inputs = [...aggregates.entries()].map(([customerId, agg]) => {
    const customer = customerById.get(customerId);
    return {
      customerId,
      memberId: customer?.member_id ?? null,
      name: customer?.name ?? "—",
      lastOrderDate: agg.lastOrderDate,
      orderCount: agg.orderCount,
      monetaryExVat: agg.monetaryExVat,
    };
  });

  const scored = scoreRfm(inputs, new Date()).sort((a, b) => b.monetaryExVat - a.monetaryExVat);

  return { customers: scored, unattributedOrders, unattributedRevenueExVat };
}
