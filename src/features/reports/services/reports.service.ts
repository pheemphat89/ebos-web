import "server-only";
import { createClient } from "@/lib/supabase/server";
import { incVatToExVat } from "@/domain/sales/vat.calc";

export interface ProductPerformanceRow {
  productId: string;
  sku: string;
  name: string;
  quantitySold: number;
  revenueExVat: number;
}

/** Units sold + revenue per product, from fulfilled sales orders only. */
export async function getProductPerformance(companyId: string): Promise<ProductPerformanceRow[]> {
  const supabase = await createClient();

  const { data: fulfilledOrders, error: ordersError } = await supabase
    .from("sales_orders")
    .select("id")
    .eq("company_id", companyId)
    .eq("status", "fulfilled");
  if (ordersError) throw new Error(`Could not load sales orders: ${ordersError.message}`);

  const orderIds = (fulfilledOrders ?? []).map((o) => o.id);
  const { data: lines, error: linesError } = orderIds.length
    ? await supabase
        .from("sales_order_lines")
        .select("product_id, quantity, unit_price_incvat, product_discount_incvat")
        .in("sales_order_id", orderIds)
    : { data: [], error: null };
  if (linesError) throw new Error(`Could not load sales order lines: ${linesError.message}`);

  // Revenue is reported ex-VAT so it stays comparable to product cost.
  // Order-level discounts and shipping are deliberately excluded here:
  // they belong to the order, not to any one product, and apportioning
  // them across lines would invent a per-product figure the data does
  // not actually support.
  const byProduct = new Map<string, { quantitySold: number; revenueExVat: number }>();
  for (const line of lines ?? []) {
    const entry = byProduct.get(line.product_id) ?? { quantitySold: 0, revenueExVat: 0 };
    entry.quantitySold += line.quantity;
    const lineNetIncVat = line.quantity * line.unit_price_incvat - line.product_discount_incvat;
    entry.revenueExVat += incVatToExVat(lineNetIncVat);
    byProduct.set(line.product_id, entry);
  }

  const productIds = [...byProduct.keys()];
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, sku, name").in("id", productIds)
    : { data: [] };
  const productById = new Map((products ?? []).map((p) => [p.id, p]));

  return [...byProduct.entries()]
    .map(([productId, agg]) => ({
      productId,
      sku: productById.get(productId)?.sku ?? "—",
      name: productById.get(productId)?.name ?? "—",
      ...agg,
    }))
    .sort((a, b) => b.revenueExVat - a.revenueExVat);
}

export interface SupplierReportRow {
  supplierId: string;
  code: string | null;
  name: string;
  poCount: number;
  totalSpend: number;
}

/** Purchase order count + total spend per supplier, across all POs regardless of status. */
export async function getSupplierReport(companyId: string): Promise<SupplierReportRow[]> {
  const supabase = await createClient();

  const [{ data: suppliers, error: suppliersError }, { data: orders, error: ordersError }] = await Promise.all([
    supabase.from("suppliers").select("id, code, name").eq("company_id", companyId),
    supabase.from("purchase_orders").select("id, supplier_id").eq("company_id", companyId),
  ]);
  if (suppliersError) throw new Error(`Could not load suppliers: ${suppliersError.message}`);
  if (ordersError) throw new Error(`Could not load purchase orders: ${ordersError.message}`);

  const orderIds = (orders ?? []).map((o) => o.id);
  const { data: lines, error: linesError } = orderIds.length
    ? await supabase.from("purchase_order_lines").select("purchase_order_id, quantity, unit_cost").in("purchase_order_id", orderIds)
    : { data: [], error: null };
  if (linesError) throw new Error(`Could not load purchase order lines: ${linesError.message}`);

  const totalByOrder = new Map<string, number>();
  for (const line of lines ?? []) {
    totalByOrder.set(line.purchase_order_id, (totalByOrder.get(line.purchase_order_id) ?? 0) + line.quantity * line.unit_cost);
  }

  const bySupplier = new Map<string, { poCount: number; totalSpend: number }>();
  for (const order of orders ?? []) {
    const entry = bySupplier.get(order.supplier_id) ?? { poCount: 0, totalSpend: 0 };
    entry.poCount += 1;
    entry.totalSpend += totalByOrder.get(order.id) ?? 0;
    bySupplier.set(order.supplier_id, entry);
  }

  return (suppliers ?? [])
    .map((s) => ({
      supplierId: s.id,
      code: s.code,
      name: s.name,
      poCount: bySupplier.get(s.id)?.poCount ?? 0,
      totalSpend: bySupplier.get(s.id)?.totalSpend ?? 0,
    }))
    .sort((a, b) => b.totalSpend - a.totalSpend);
}

export interface FulfilmentSummary {
  statusCounts: { status: string; count: number }[];
  pendingOrders: { orderNo: string; customerName: string; orderDate: string; daysPending: number }[];
}

/** Sales order counts by status, plus how long each confirmed-but-unfulfilled order has been waiting. */
export async function getFulfilmentSummary(companyId: string): Promise<FulfilmentSummary> {
  const supabase = await createClient();
  const { data: orders, error } = await supabase
    .from("sales_orders")
    .select("order_no, customer_name, order_date, status")
    .eq("company_id", companyId);
  if (error) throw new Error(`Could not load sales orders: ${error.message}`);

  const counts = new Map<string, number>();
  for (const o of orders ?? []) {
    counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
  }

  const now = Date.now();
  const pendingOrders = (orders ?? [])
    .filter((o) => o.status === "confirmed")
    .map((o) => ({
      orderNo: o.order_no,
      customerName: o.customer_name,
      orderDate: o.order_date,
      daysPending: Math.floor((now - new Date(o.order_date).getTime()) / 86_400_000),
    }))
    .sort((a, b) => b.daysPending - a.daysPending);

  return {
    statusCounts: [...counts.entries()].map(([status, count]) => ({ status, count })),
    pendingOrders,
  };
}
