import "server-only";
import { createClient } from "@/lib/supabase/server";
import { recordMovement } from "@/features/inventory/services/inventory.repository";
import { createCostEntryFromReceipt } from "@/features/costing/services/costing.service";
import type { Database } from "@/lib/supabase/database.types";

export type PurchaseOrderRow = Database["public"]["Tables"]["purchase_orders"]["Row"];
export type PurchaseOrderLineRow = Database["public"]["Tables"]["purchase_order_lines"]["Row"];

export interface PurchaseOrderListItem extends PurchaseOrderRow {
  supplierName: string;
  lineCount: number;
  totalCost: number;
}

export interface PurchaseOrderDetail extends PurchaseOrderRow {
  supplierName: string;
  lines: (PurchaseOrderLineRow & { sku: string; productName: string })[];
}

async function nextPoNumber(companyId: string): Promise<string> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("purchase_orders")
    .select("id", { count: "exact", head: true })
    .eq("company_id", companyId);
  if (error) throw new Error(`Could not generate PO number: ${error.message}`);
  return `PO-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export async function listPurchaseOrders(companyId: string): Promise<PurchaseOrderListItem[]> {
  const supabase = await createClient();
  const [{ data: orders, error: ordersError }, { data: suppliers }, { data: lines }] = await Promise.all([
    supabase.from("purchase_orders").select("*").eq("company_id", companyId).order("created_at", { ascending: false }),
    supabase.from("suppliers").select("id, name").eq("company_id", companyId),
    supabase.from("purchase_order_lines").select("purchase_order_id, quantity, unit_cost").eq("company_id", companyId),
  ]);
  if (ordersError) throw new Error(`Could not list purchase orders: ${ordersError.message}`);

  const supplierNames = new Map((suppliers ?? []).map((s) => [s.id, s.name]));
  const linesByOrder = new Map<string, { count: number; total: number }>();
  for (const line of lines ?? []) {
    const entry = linesByOrder.get(line.purchase_order_id) ?? { count: 0, total: 0 };
    entry.count += 1;
    entry.total += line.quantity * line.unit_cost;
    linesByOrder.set(line.purchase_order_id, entry);
  }

  return (orders ?? []).map((o) => ({
    ...o,
    supplierName: supplierNames.get(o.supplier_id) ?? "—",
    lineCount: linesByOrder.get(o.id)?.count ?? 0,
    totalCost: linesByOrder.get(o.id)?.total ?? 0,
  }));
}

export async function getPurchaseOrder(companyId: string, id: string): Promise<PurchaseOrderDetail | null> {
  const supabase = await createClient();
  const { data: order, error: orderError } = await supabase
    .from("purchase_orders")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", id)
    .maybeSingle();
  if (orderError) throw new Error(`Could not load purchase order: ${orderError.message}`);
  if (!order) return null;

  const [{ data: supplier }, { data: lines, error: linesError }] = await Promise.all([
    supabase.from("suppliers").select("name").eq("id", order.supplier_id).maybeSingle(),
    supabase.from("purchase_order_lines").select("*").eq("purchase_order_id", id),
  ]);
  if (linesError) throw new Error(`Could not load order lines: ${linesError.message}`);

  const productIds = [...new Set((lines ?? []).map((l) => l.product_id))];
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, sku, name").in("id", productIds)
    : { data: [] };
  const productById = new Map((products ?? []).map((p) => [p.id, p]));

  return {
    ...order,
    supplierName: supplier?.name ?? "—",
    lines: (lines ?? []).map((l) => {
      const product = productById.get(l.product_id);
      return { ...l, sku: product?.sku ?? "—", productName: product?.name ?? "—" };
    }),
  };
}

export async function createPurchaseOrder(
  companyId: string,
  input: { supplierId: string; orderDate: string; lines: { productId: string; quantity: number; unitCost: number }[] }
): Promise<string> {
  const supabase = await createClient();
  const poNo = await nextPoNumber(companyId);

  const { data: order, error: orderError } = await supabase
    .from("purchase_orders")
    .insert({ company_id: companyId, po_no: poNo, supplier_id: input.supplierId, order_date: input.orderDate })
    .select("id")
    .single();
  if (orderError || !order) throw new Error(`Could not create purchase order: ${orderError?.message}`);

  const { error: linesError } = await supabase.from("purchase_order_lines").insert(
    input.lines.map((l) => ({
      company_id: companyId,
      purchase_order_id: order.id,
      product_id: l.productId,
      quantity: l.quantity,
      unit_cost: l.unitCost,
    }))
  );
  if (linesError) throw new Error(`Could not save order lines: ${linesError.message}`);

  return order.id;
}

export async function setPurchaseOrderStatus(
  companyId: string,
  id: string,
  status: "ordered" | "cancelled"
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("purchase_orders")
    .update({ status })
    .eq("company_id", companyId)
    .eq("id", id)
    .eq("status", status === "ordered" ? "draft" : "draft");
  if (error) throw new Error(`Could not update purchase order: ${error.message}`);
}

/**
 * Receiving is the event that makes stock and cost data real: each line
 * adds a stock movement AND a cost entry (purchase_cost = unit_cost, no
 * separate freight/duty/handling/overhead breakdown from a PO — those
 * still come from the manual costing form when needed). This is what
 * makes "Product Cost" on the Product Master genuinely PO-derived.
 */
export async function receivePurchaseOrder(companyId: string, id: string): Promise<void> {
  const order = await getPurchaseOrder(companyId, id);
  if (!order) throw new Error("Purchase order not found.");
  if (order.status !== "ordered") throw new Error("Only an ordered PO can be received.");

  for (const line of order.lines) {
    await recordMovement(companyId, {
      productId: line.product_id,
      movementType: "purchase",
      quantityDelta: line.quantity,
      reference: order.po_no,
    });
    await createCostEntryFromReceipt(companyId, {
      productId: line.product_id,
      supplierId: order.supplier_id,
      purchaseCost: line.unit_cost,
    });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("purchase_orders")
    .update({ status: "received" })
    .eq("company_id", companyId)
    .eq("id", id);
  if (error) throw new Error(`Could not mark purchase order received: ${error.message}`);
}
