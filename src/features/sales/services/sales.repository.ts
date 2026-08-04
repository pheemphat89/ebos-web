import "server-only";
import { createClient } from "@/lib/supabase/server";
import { recordMovement, getStockOnHand } from "@/features/inventory/services/inventory.repository";
import { calcOrderTotals, reconcileGrandTotal, type OrderTotals } from "@/domain/sales/vat.calc";
import type { Database } from "@/lib/supabase/database.types";

export type SalesOrderRow = Database["public"]["Tables"]["sales_orders"]["Row"];
export type SalesOrderLineRow = Database["public"]["Tables"]["sales_order_lines"]["Row"];

export interface SalesOrderListItem extends SalesOrderRow {
  lineCount: number;
  totals: OrderTotals;
}

export interface SalesOrderDetail extends SalesOrderRow {
  lines: (SalesOrderLineRow & { sku: string; productName: string; lineIncVat: number })[];
  totals: OrderTotals;
  /** Set when the source's stated Grand Total disagrees with the lines beyond rounding. */
  reconciliation: { ok: true } | { ok: false; difference: number };
}

/** Order-level charges, read straight off the order row into the shape vat.calc expects. */
function chargesOf(order: SalesOrderRow) {
  return {
    couponDiscountIncVat: order.coupon_discount_incvat,
    platformDiscountIncVat: order.platform_discount_incvat,
    memberDiscountIncVat: order.member_discount_incvat,
    pointDiscountIncVat: order.point_discount_incvat,
    shippingChargeIncVat: order.shipping_charge_incvat,
  };
}

async function nextOrderNumber(companyId: string): Promise<string> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("sales_orders")
    .select("id", { count: "exact", head: true })
    .eq("company_id", companyId);
  if (error) throw new Error(`Could not generate order number: ${error.message}`);
  return `SO-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export async function listSalesOrders(companyId: string): Promise<SalesOrderListItem[]> {
  const supabase = await createClient();
  const [{ data: orders, error: ordersError }, { data: lines }] = await Promise.all([
    supabase.from("sales_orders").select("*").eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase
      .from("sales_order_lines")
      .select("sales_order_id, quantity, unit_price_incvat, product_discount_incvat")
      .eq("company_id", companyId),
  ]);
  if (ordersError) throw new Error(`Could not list sales orders: ${ordersError.message}`);

  const linesByOrder = new Map<string, { count: number; incVatAmounts: number[]; productDiscount: number }>();
  for (const line of lines ?? []) {
    const entry = linesByOrder.get(line.sales_order_id) ?? { count: 0, incVatAmounts: [], productDiscount: 0 };
    entry.count += 1;
    entry.incVatAmounts.push(line.quantity * line.unit_price_incvat);
    entry.productDiscount += line.product_discount_incvat;
    linesByOrder.set(line.sales_order_id, entry);
  }

  return (orders ?? []).map((o) => {
    const entry = linesByOrder.get(o.id) ?? { count: 0, incVatAmounts: [], productDiscount: 0 };
    return {
      ...o,
      lineCount: entry.count,
      totals: calcOrderTotals({
        lineAmountsIncVat: entry.incVatAmounts,
        productDiscountIncVat: entry.productDiscount,
        ...chargesOf(o),
      }),
    };
  });
}

export async function getSalesOrder(companyId: string, id: string): Promise<SalesOrderDetail | null> {
  const supabase = await createClient();
  const { data: order, error: orderError } = await supabase
    .from("sales_orders")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", id)
    .maybeSingle();
  if (orderError) throw new Error(`Could not load sales order: ${orderError.message}`);
  if (!order) return null;

  const { data: lines, error: linesError } = await supabase
    .from("sales_order_lines")
    .select("*")
    .eq("sales_order_id", id);
  if (linesError) throw new Error(`Could not load order lines: ${linesError.message}`);

  const productIds = [...new Set((lines ?? []).map((l) => l.product_id))];
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, sku, name").in("id", productIds)
    : { data: [] };
  const productById = new Map((products ?? []).map((p) => [p.id, p]));

  const enrichedLines = (lines ?? []).map((l) => {
    const product = productById.get(l.product_id);
    return {
      ...l,
      sku: product?.sku ?? "—",
      productName: product?.name ?? "—",
      lineIncVat: l.quantity * l.unit_price_incvat,
    };
  });

  const totals = calcOrderTotals({
    lineAmountsIncVat: enrichedLines.map((l) => l.lineIncVat),
    productDiscountIncVat: enrichedLines.reduce((sum, l) => sum + l.product_discount_incvat, 0),
    ...chargesOf(order),
  });

  return {
    ...order,
    lines: enrichedLines,
    totals,
    reconciliation: reconcileGrandTotal(totals.netIncVat, order.grand_total_incvat, enrichedLines.length),
  };
}

export async function createSalesOrder(
  companyId: string,
  input: {
    customerName: string;
    orderDate: string;
    lines: { productId: string; quantity: number; unitPriceIncVat: number }[];
  }
): Promise<string> {
  const supabase = await createClient();
  const orderNo = await nextOrderNumber(companyId);

  const { data: order, error: orderError } = await supabase
    .from("sales_orders")
    .insert({ company_id: companyId, order_no: orderNo, customer_name: input.customerName, order_date: input.orderDate })
    .select("id")
    .single();
  if (orderError || !order) throw new Error(`Could not create sales order: ${orderError?.message}`);

  const { error: linesError } = await supabase.from("sales_order_lines").insert(
    input.lines.map((l) => ({
      company_id: companyId,
      sales_order_id: order.id,
      product_id: l.productId,
      quantity: l.quantity,
      unit_price_incvat: l.unitPriceIncVat,
    }))
  );
  if (linesError) throw new Error(`Could not save order lines: ${linesError.message}`);

  return order.id;
}

export async function setSalesOrderStatus(
  companyId: string,
  id: string,
  status: "confirmed" | "cancelled"
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("sales_orders")
    .update({ status })
    .eq("company_id", companyId)
    .eq("id", id);
  if (error) throw new Error(`Could not update sales order: ${error.message}`);
}

/**
 * Fulfilling is the event that deducts stock. Every line's availability
 * is checked up front (aggregated per product, in case the same product
 * appears on more than one line) so a partially-insufficient order fails
 * atomically rather than deducting some lines and not others.
 */
export async function fulfillSalesOrder(companyId: string, id: string): Promise<void> {
  const order = await getSalesOrder(companyId, id);
  if (!order) throw new Error("Sales order not found.");
  if (order.status !== "confirmed") throw new Error("Only a confirmed order can be fulfilled.");

  const neededByProduct = new Map<string, number>();
  for (const line of order.lines) {
    neededByProduct.set(line.product_id, (neededByProduct.get(line.product_id) ?? 0) + line.quantity);
  }

  for (const [productId, needed] of neededByProduct) {
    const available = await getStockOnHand(companyId, productId);
    if (available < needed) {
      const line = order.lines.find((l) => l.product_id === productId);
      throw new Error(
        `Not enough stock for ${line?.productName ?? productId}: need ${needed}, have ${available}.`
      );
    }
  }

  for (const line of order.lines) {
    await recordMovement(companyId, {
      productId: line.product_id,
      movementType: "sale",
      quantityDelta: -line.quantity,
      reference: order.order_no,
    });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("sales_orders")
    .update({ status: "fulfilled" })
    .eq("company_id", companyId)
    .eq("id", id);
  if (error) throw new Error(`Could not mark sales order fulfilled: ${error.message}`);
}
