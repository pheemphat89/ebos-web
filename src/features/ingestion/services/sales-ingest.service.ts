import "server-only";
import type { DbClient } from "@/lib/supabase/service";
import {
  normalizeSalesRows,
  type FlatSalesRow,
  type NormalizedCustomer,
  type NormalizedSalesOrder,
  type RowError,
} from "@/domain/ingestion/sales-record.parse";
import { calcOrderTotals, reconcileGrandTotal } from "@/domain/sales/vat.calc";

export interface IngestSummary {
  rowsReceived: number;
  imported: number;
  /** Orders whose order_no already existed — re-running the same source is a no-op, not a duplicate. */
  skipped: number;
  failed: number;
  errors: RowError[];
  /** Orders that imported cleanly but whose stated Grand Total disagrees with their lines. */
  warnings: string[];
}

/**
 * The one write path for sales records, whatever produced them.
 *
 * Takes a Supabase client rather than creating one so it can run either as
 * the signed-in user (CSV upload, Sheets sync — RLS enforced) or under the
 * service role (inbound API, where the caller has no session and company_id
 * comes from the authenticated API key).
 *
 * Idempotency is by order_no: an order number already present for this
 * company is skipped rather than re-imported or overwritten. That makes a
 * repeated sheet sync or a POS webhook retry safe, and means a hand-edited
 * order is never silently clobbered by the next sync.
 */
export async function ingestSalesRows(
  supabase: DbClient,
  companyId: string,
  rows: FlatSalesRow[]
): Promise<IngestSummary> {
  const { orders, errors } = normalizeSalesRows(rows);
  const summary: IngestSummary = {
    rowsReceived: rows.length,
    imported: 0,
    skipped: 0,
    failed: errors.length,
    errors,
    warnings: [],
  };
  if (orders.length === 0) return summary;

  const productIdByKey = await resolveProducts(supabase, companyId, orders);

  const { data: existing, error: existingError } = await supabase
    .from("sales_orders")
    .select("order_no")
    .eq("company_id", companyId);
  if (existingError) throw new Error(`Could not check existing orders: ${existingError.message}`);
  const existingOrderNos = new Set((existing ?? []).map((o) => o.order_no));

  const fresh: NormalizedSalesOrder[] = [];
  for (const order of orders) {
    if (existingOrderNos.has(order.orderNo)) summary.skipped += 1;
    else fresh.push(order);
  }
  if (fresh.length === 0) return summary;

  const customerIdByOrderNo = await upsertCustomers(supabase, companyId, fresh);

  const { data: inserted, error: insertError } = await supabase
    .from("sales_orders")
    .insert(
      fresh.map((o) => ({
        company_id: companyId,
        order_no: o.orderNo,
        customer_name: o.customer.name,
        customer_id: customerIdByOrderNo.get(o.orderNo) ?? null,
        order_date: o.orderDate,
        order_time: o.orderTime,
        channel: o.channel,
        branch: o.branch,
        promotion_id: o.promotionId,
        shipping_charge_incvat: o.shippingChargeIncVat,
        coupon_discount_incvat: o.couponDiscountIncVat,
        platform_discount_incvat: o.platformDiscountIncVat,
        member_discount_incvat: o.memberDiscountIncVat,
        point_discount_incvat: o.pointDiscountIncVat,
        point_redeem: o.pointRedeem,
        grand_total_incvat: o.statedGrandTotalIncVat,
        // `fulfilled` is written only after its stock movements land below,
        // so a failure part-way can never leave an order marked fulfilled
        // with no corresponding deduction in the ledger.
        status: o.status === "fulfilled" ? ("confirmed" as const) : o.status,
      }))
    )
    .select("id, order_no");
  if (insertError) throw new Error(`Could not import sales orders: ${insertError.message}`);

  const orderIdByNo = new Map((inserted ?? []).map((o) => [o.order_no, o.id]));

  const lineRows = fresh.flatMap((o) => {
    const orderId = orderIdByNo.get(o.orderNo);
    if (!orderId) return [];
    return o.lines.map((l) => ({
      company_id: companyId,
      sales_order_id: orderId,
      product_id: productIdByKey.get(l.sku.toLowerCase())!,
      quantity: l.quantity,
      unit_price_incvat: l.unitPriceIncVat,
      rrp_price_incvat: l.rrpPriceIncVat,
      product_discount_incvat: l.productDiscountIncVat,
    }));
  });

  const { error: linesError } = await supabase.from("sales_order_lines").insert(lineRows);
  if (linesError) throw new Error(`Could not import order lines: ${linesError.message}`);

  // The source's stated Grand Total is kept rather than trusted: if it
  // disagrees with the lines beyond rounding, the order still imports but
  // says so, because a silent mismatch means some charge column is missing
  // from the feed and every figure built on it would be quietly wrong.
  for (const o of fresh) {
    const totals = calcOrderTotals({
      lineAmountsIncVat: o.lines.map((l) => l.quantity * l.unitPriceIncVat),
      productDiscountIncVat: o.lines.reduce((sum, l) => sum + l.productDiscountIncVat, 0),
      couponDiscountIncVat: o.couponDiscountIncVat,
      platformDiscountIncVat: o.platformDiscountIncVat,
      memberDiscountIncVat: o.memberDiscountIncVat,
      pointDiscountIncVat: o.pointDiscountIncVat,
      shippingChargeIncVat: o.shippingChargeIncVat,
    });
    const check = reconcileGrandTotal(totals.netIncVat, o.statedGrandTotalIncVat, o.lines.length);
    if (!check.ok) {
      summary.warnings.push(
        `${o.orderNo}: stated grand_total ${o.statedGrandTotalIncVat?.toFixed(2)} vs computed ${totals.netIncVat.toFixed(2)} (off by ${check.difference.toFixed(2)}).`
      );
    }
  }

  // Orders imported as already fulfilled deduct stock, matching what
  // manual fulfilment does — otherwise importing historical sales would
  // leave inventory overstated by everything ever sold.
  const fulfilled = fresh.filter((o) => o.status === "fulfilled");
  if (fulfilled.length > 0) {
    const movements = fulfilled.flatMap((o) =>
      o.lines.map((l) => ({
        company_id: companyId,
        product_id: productIdByKey.get(l.sku.toLowerCase())!,
        movement_type: "sale" as const,
        quantity_delta: -l.quantity,
        reference: o.orderNo,
        note: "Imported sales record",
      }))
    );
    const { error: movementError } = await supabase.from("inventory_movements").insert(movements);
    if (movementError) throw new Error(`Could not record stock movements: ${movementError.message}`);

    const fulfilledIds = fulfilled.map((o) => orderIdByNo.get(o.orderNo)).filter((id): id is string => Boolean(id));
    const { error: statusError } = await supabase
      .from("sales_orders")
      .update({ status: "fulfilled" })
      .eq("company_id", companyId)
      .in("id", fulfilledIds);
    if (statusError) throw new Error(`Could not mark orders fulfilled: ${statusError.message}`);
  }

  summary.imported = fresh.length;
  return summary;
}

/**
 * Maps every line's product key to a product id in one query.
 *
 * The normaliser accepts either SKU or barcode, so both are matched here —
 * this is what makes the barcode-scan input path work without a separate
 * code path. Unknown keys fail the whole import rather than auto-creating
 * products: a typo in a spreadsheet would otherwise spawn phantom SKUs
 * that then skew every product report.
 */
async function resolveProducts(
  supabase: DbClient,
  companyId: string,
  orders: NormalizedSalesOrder[]
): Promise<Map<string, string>> {
  const { data: products, error } = await supabase
    .from("products")
    .select("id, sku, barcode")
    .eq("company_id", companyId);
  if (error) throw new Error(`Could not load products: ${error.message}`);

  const byKey = new Map<string, string>();
  for (const p of products ?? []) {
    byKey.set(p.sku.toLowerCase(), p.id);
    if (p.barcode) byKey.set(p.barcode.toLowerCase(), p.id);
  }

  const keys = [...new Set(orders.flatMap((o) => o.lines.map((l) => l.sku.toLowerCase())))];
  const missing = keys.filter((k) => !byKey.has(k));
  if (missing.length > 0) {
    throw new Error(
      `These SKUs/barcodes are not in your product catalog: ${missing.slice(0, 10).join(", ")}` +
        `${missing.length > 10 ? ` and ${missing.length - 10} more` : ""}. Add them under Products first.`
    );
  }

  return byKey;
}

/**
 * Upserts customers and returns the customer id per order number.
 *
 * Member ID is the identity key. Rows without one (walk-in customers) get
 * no customer record at all rather than a new anonymous row per order —
 * that would inflate the customer count and make every CRM metric
 * meaningless. Their name still lands on the order itself.
 */
async function upsertCustomers(
  supabase: DbClient,
  companyId: string,
  orders: NormalizedSalesOrder[]
): Promise<Map<string, string>> {
  const byMemberId = new Map<string, NormalizedCustomer>();
  for (const o of orders) {
    if (o.customer.memberId) byMemberId.set(o.customer.memberId, o.customer);
  }
  if (byMemberId.size === 0) return new Map();

  const { data: upserted, error } = await supabase
    .from("customers")
    .upsert(
      [...byMemberId.values()].map((c) => ({
        company_id: companyId,
        member_id: c.memberId,
        name: c.name,
        phone: c.phone,
        shipping_address: c.shippingAddress,
        zip_code: c.zipCode,
        billing_address: c.billingAddress,
        tax_id: c.taxId,
        customer_branch_id: c.customerBranchId,
        updated_at: new Date().toISOString(),
      })),
      { onConflict: "company_id,member_id" }
    )
    .select("id, member_id");
  if (error) throw new Error(`Could not save customers: ${error.message}`);

  const idByMemberId = new Map((upserted ?? []).map((c) => [c.member_id, c.id]));

  const result = new Map<string, string>();
  for (const o of orders) {
    const id = o.customer.memberId ? idByMemberId.get(o.customer.memberId) : undefined;
    if (id) result.set(o.orderNo, id);
  }
  return result;
}

/** Append-only audit row so Data sources can show an honest sync history. */
export async function recordIngestionRun(
  supabase: DbClient,
  companyId: string,
  input: {
    connectionId?: string | null;
    stream: "sales_record" | "purchasing" | "inventory_adjustment" | "online_ad" | "social_media" | "customer_service";
    method: "manual" | "csv" | "google_sheet" | "api" | "pos" | "meta" | "line";
    rowsReceived: number;
    rowsImported: number;
    rowsFailed: number;
    error?: string | null;
  }
): Promise<void> {
  // A failure to write the audit row must not fail the import itself —
  // the data landing matters more than the bookkeeping about it.
  await supabase.from("ingestion_runs").insert({
    company_id: companyId,
    connection_id: input.connectionId ?? null,
    stream: input.stream,
    method: input.method,
    rows_received: input.rowsReceived,
    rows_imported: input.rowsImported,
    rows_failed: input.rowsFailed,
    error: input.error ?? null,
  });
}
