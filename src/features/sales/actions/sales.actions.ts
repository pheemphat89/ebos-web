"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { requireGroup } from "@/lib/session";
import { parseCsv } from "@/lib/csv";
import { findPostcode } from "@/features/geography/services/geography";
import { SALES_STATUSES, requiredSalesAttrs } from "../types/sales-attrs";
import type { SalesActionState, SalesImportState } from "./state";
import type {
  CustomerRow,
  SalesOrderLineRow,
  SalesOrderRow,
  SalesOrderStatus,
} from "@/database/types/database.types";

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function toNumber(raw: string): number {
  const value = Number(raw.replace(/,/g, ""));
  return raw === "" || Number.isNaN(value) ? 0 : value;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function asStatus(raw: string): SalesOrderStatus {
  return SALES_STATUSES.find((s) => s === raw) ?? "pending";
}

interface DraftLine {
  sku: string;
  quantity: number;
  rrp: number;
  price: number;
}

/**
 * Totals an order the one way the whole system agrees on.
 *
 * Line totals are rounded individually and then summed, not summed and
 * rounded once. The per-line figure is what the customer sees on the
 * invoice, so the order total has to be the sum of exactly those numbers
 * — otherwise the invoice lines do not add up to the invoice.
 */
function totalFor(lines: DraftLine[], order: {
  shipping: number;
  coupon: number;
  platform: number;
  member: number;
  point: number;
}): { lineTotals: number[]; grandTotal: number } {
  const lineTotals = lines.map((l) => round2(l.quantity * l.price));
  const subtotal = lineTotals.reduce((sum, t) => sum + t, 0);
  const grandTotal = Math.max(
    0,
    round2(subtotal + order.shipping - order.coupon - order.platform - order.member - order.point)
  );
  return { lineTotals, grandTotal };
}

/**
 * Records a sale.
 *
 * Order of writes matters. The customer is upserted first so the order can
 * point at a real row; the order is written next; the lines last. There is
 * no transaction available over PostgREST, so if the lines fail the order
 * is deleted again — a compensating delete, not a rollback, but it is the
 * difference between a failed save and a permanent headerless order that
 * shows up in every report as a sale with no products.
 */
export async function createSalesOrderAction(
  _prev: SalesActionState,
  form: FormData
): Promise<SalesActionState> {
  await requireGroup("execution");

  const orderNo = text(form, "order_no").toUpperCase();
  const orderDate = text(form, "order_date");
  const channel = text(form, "channel");
  const customerName = text(form, "customer_name");

  const missing = [
    !orderNo && "Order no.",
    !orderDate && "Order date",
    !channel && "Channel",
    !customerName && "Customer name",
  ].filter(Boolean);

  if (missing.length > 0) {
    return { ok: false, error: `Required: ${missing.join(", ")}.`, created: null };
  }

  // getAll preserves DOM order, so the three arrays line up index for
  // index without needing the row number encoded into each field name.
  const skus = form.getAll("line_sku").map((v) => String(v).trim().toUpperCase());
  const quantities = form.getAll("line_qty").map((v) => toNumber(String(v)));
  const prices = form.getAll("line_price").map((v) => toNumber(String(v)));
  const rrps = form.getAll("line_rrp").map((v) => toNumber(String(v)));

  const supabase = await createClient();

  const { data: productRows, error: productError } = await supabase
    .from("products")
    .select("id, sku, product_name, rrp_price_incvat, standard_cost_exvat");

  if (productError) {
    return { ok: false, error: productError.message, created: null };
  }

  const bySku = new Map((productRows ?? []).map((p) => [p.sku.toUpperCase(), p]));

  const lines: DraftLine[] = [];
  for (let i = 0; i < skus.length; i++) {
    const sku = skus[i] ?? "";
    if (!sku) continue; // A blank row is an untouched row, not an error.
    if (!bySku.has(sku)) {
      return { ok: false, error: `Line ${i + 1}: SKU "${sku}" is not in the product master.`, created: null };
    }
    const quantity = quantities[i] ?? 0;
    if (quantity <= 0) {
      return { ok: false, error: `Line ${i + 1}: quantity must be greater than zero.`, created: null };
    }
    lines.push({
      sku,
      quantity,
      rrp: rrps[i] ?? 0,
      price: prices[i] ?? 0,
    });
  }

  if (lines.length === 0) {
    return { ok: false, error: "Add at least one line item.", created: null };
  }

  const orderMoney = {
    shipping: toNumber(text(form, "shipping_charge_incvat")),
    coupon: toNumber(text(form, "coupon_discount_incvat")),
    platform: toNumber(text(form, "platform_discount_incvat")),
    member: toNumber(text(form, "member_discount_incvat")),
    point: toNumber(text(form, "point_discount_incvat")),
  };

  const { lineTotals, grandTotal } = totalFor(lines, orderMoney);

  const memberId = text(form, "member_id") || null;
  const province = text(form, "ship_province");
  const district = text(form, "ship_district");
  const subdistrict = text(form, "ship_subdistrict");
  const postcode = text(form, "ship_postcode");

  const address = {
    addr_line1: text(form, "ship_line1") || null,
    addr_line2: text(form, "ship_line2") || null,
    subdistrict: subdistrict || null,
    district: district || null,
    province: province || null,
    postcode: postcode || null,
  };

  /**
   * The customer record.
   *
   * A member ID is a promise that this person is the same person next
   * time, so the row is upserted on it and the order points at the id.
   * Without one the sale is a walk-in: recorded on the order, but not
   * given a customer row that nothing could ever match again.
   */
  let customerId: string | null = null;
  if (memberId) {
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .upsert(
        {
          member_id: memberId,
          name: customerName,
          phone: text(form, "customer_phone") || null,
          tax_id: text(form, "customer_tax_id") || null,
          branch_id: text(form, "branch_id") || null,
          ...address,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "member_id" }
      )
      .select("id")
      .single<Pick<CustomerRow, "id">>();

    if (customerError) {
      return { ok: false, error: `Customer: ${customerError.message}`, created: null };
    }
    customerId = customer?.id ?? null;
  }

  const orderPayload: Partial<SalesOrderRow> = {
    order_no: orderNo,
    external_order_id: text(form, "external_order_id") || null,
    order_date: orderDate,
    order_time: text(form, "order_time") || null,
    channel,
    branch_id: text(form, "branch_id") || null,
    customer_id: customerId,
    customer_name: customerName,
    customer_phone: text(form, "customer_phone") || null,
    customer_tax_id: text(form, "customer_tax_id") || null,
    member_id: memberId,
    ship_line1: address.addr_line1,
    ship_line2: address.addr_line2,
    ship_subdistrict: address.subdistrict,
    ship_district: address.district,
    ship_province: address.province,
    ship_postcode: address.postcode,
    status: asStatus(text(form, "status")),
    payment_method: text(form, "payment_method") || null,
    promotion_id: text(form, "promotion_id") || null,
    tracking_no: text(form, "tracking_no") || null,
    shipping_charge_incvat: orderMoney.shipping,
    coupon_discount_incvat: orderMoney.coupon,
    platform_discount_incvat: orderMoney.platform,
    member_discount_incvat: orderMoney.member,
    point_discount_incvat: orderMoney.point,
    point_redeem: Math.round(toNumber(text(form, "point_redeem"))),
    grand_total_incvat: grandTotal,
    note: text(form, "note") || null,
  };

  const { data: order, error: orderError } = await supabase
    .from("sales_orders")
    .insert(orderPayload)
    .select("id")
    .single<Pick<SalesOrderRow, "id">>();

  if (orderError || !order) {
    return {
      ok: false,
      error:
        orderError?.code === "23505"
          ? `Order no. "${orderNo}" already exists.`
          : (orderError?.message ?? "Could not save the order."),
      created: null,
    };
  }

  const linePayload: Partial<SalesOrderLineRow>[] = lines.map((line, index) => {
    const product = bySku.get(line.sku)!;
    return {
      sales_order_id: order.id,
      line_no: index + 1,
      product_id: product.id,
      sku: line.sku,
      product_name: product.product_name,
      quantity: line.quantity,
      // RRP falls back to the master when the form did not supply one, so
      // a line always records what the full price was at the time of sale.
      rrp_price_incvat: line.rrp || product.rrp_price_incvat,
      unit_price_incvat: line.price,
      product_discount_incvat: 0,
      line_total_incvat: lineTotals[index] ?? 0,
      unit_cost_exvat: product.standard_cost_exvat,
    };
  });

  const { error: lineError } = await supabase.from("sales_order_lines").insert(linePayload);

  if (lineError) {
    await supabase.from("sales_orders").delete().eq("id", order.id);
    return { ok: false, error: `Lines: ${lineError.message}. Nothing was saved.`, created: null };
  }

  revalidatePath("/execution/sales");
  revalidatePath("/dashboard");
  return { ok: true, error: null, created: orderNo };
}

/**
 * Bulk import from the sales template.
 *
 * Rows are grouped into orders by order_no, with order-level columns read
 * from the FIRST row of each group and ignored thereafter — the shape the
 * template documents. Everything is validated before anything is written,
 * and one bad row rejects the file: a half-imported day of sales cannot be
 * re-uploaded without duplicating whatever landed.
 */
export async function importSalesAction(
  _prev: SalesImportState,
  form: FormData
): Promise<SalesImportState> {
  await requireGroup("execution");

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, orders: 0, lines: 0, errors: ["Choose a CSV file first."] };
  }

  const parsed = parseCsv(await file.text());
  if ("error" in parsed) return { ok: false, orders: 0, lines: 0, errors: [parsed.error] };

  const supabase = await createClient();
  const [products, branches, existing] = await Promise.all([
    supabase.from("products").select("id, sku, product_name, rrp_price_incvat, standard_cost_exvat"),
    supabase.from("branches").select("id, code"),
    supabase.from("sales_orders").select("order_no"),
  ]);

  const bySku = new Map((products.data ?? []).map((p) => [p.sku.toUpperCase(), p]));
  const byBranch = new Map((branches.data ?? []).map((b) => [b.code.toUpperCase(), b.id]));
  const alreadyThere = new Set((existing.data ?? []).map((o) => o.order_no.toUpperCase()));

  const errors: string[] = [];
  const groups = new Map<string, { first: Record<string, string>; rows: { row: Record<string, string>; line: number }[] }>();

  parsed.records.forEach((record, index) => {
    const line = index + 2; // +1 header, +1 because humans count from 1.
    const get = (key: string) => (record[key] ?? "").trim();
    const orderNo = get("order_no").toUpperCase();

    if (!orderNo) {
      errors.push(`Row ${line}: order_no is required on every row, including continuation rows.`);
      return;
    }

    for (const attr of requiredSalesAttrs()) {
      // Order-level requirements apply to the first row of a group only;
      // line-level ones apply to every row.
      const isFirst = !groups.has(orderNo);
      if (attr.scope === "order" && !isFirst) continue;
      if (!get(attr.key)) errors.push(`Row ${line}: ${attr.labelEn} is required.`);
    }

    const group = groups.get(orderNo);
    if (group) group.rows.push({ row: record, line });
    else groups.set(orderNo, { first: record, rows: [{ row: record, line }] });
  });

  const orderPayload: Partial<SalesOrderRow>[] = [];
  const linesByOrderNo = new Map<string, DraftLine[]>();

  for (const [orderNo, group] of groups) {
    const get = (key: string) => (group.first[key] ?? "").trim();

    if (alreadyThere.has(orderNo)) {
      errors.push(`Order ${orderNo} already exists. Remove it from the file or delete the existing order.`);
      continue;
    }

    const province = get("ship_province");
    const district = get("ship_district");
    const subdistrict = get("ship_subdistrict");
    const postcode = get("ship_postcode");

    // The address is checked against the real Thai geography, not just
    // for presence. A postcode that does not belong to its subdistrict
    // produces a parcel that ships confidently to the wrong depot.
    if (province && district && subdistrict) {
      const expected = findPostcode(province, district, subdistrict);
      if (!expected) {
        errors.push(`Order ${orderNo}: ${subdistrict} / ${district} / ${province} is not a real Thai address.`);
      } else if (postcode && postcode !== expected) {
        errors.push(`Order ${orderNo}: postcode ${postcode} does not match ${subdistrict} — expected ${expected}.`);
      }
    }

    const branchCode = get("branch_code").toUpperCase();
    if (branchCode && !byBranch.has(branchCode)) {
      errors.push(`Order ${orderNo}: unknown branch code "${branchCode}".`);
    }

    const statusRaw = get("status");
    if (statusRaw && !SALES_STATUSES.some((s) => s === statusRaw)) {
      errors.push(`Order ${orderNo}: status must be one of ${SALES_STATUSES.join(", ")} — got "${statusRaw}".`);
    }

    const lines: DraftLine[] = [];
    for (const { row, line } of group.rows) {
      const cell = (key: string) => (row[key] ?? "").trim();
      const sku = cell("sku").toUpperCase();
      if (!sku) continue;

      const product = bySku.get(sku);
      if (!product) {
        errors.push(`Row ${line}: SKU "${sku}" is not in the product master.`);
        continue;
      }

      const quantity = toNumber(cell("quantity"));
      if (quantity <= 0) {
        errors.push(`Row ${line}: quantity must be greater than zero.`);
        continue;
      }

      const price = toNumber(cell("unit_price_incvat"));
      const draft: DraftLine = {
        sku,
        quantity,
        rrp: toNumber(cell("rrp_price_incvat")) || product.rrp_price_incvat,
        price,
      };

      // A supplied line total is checked, never trusted. Reporting the
      // disagreement is the point; silently overwriting it would hide a
      // broken export from whatever system produced the file.
      const supplied = cell("line_total_incvat");
      if (supplied) {
        const expected = round2(quantity * price);
        if (Math.abs(toNumber(supplied) - expected) > 0.01) {
          errors.push(
            `Row ${line}: line_total_incvat is ${supplied} but ${quantity} x ${price} is ${expected.toFixed(2)}.`
          );
        }
      }

      lines.push(draft);
    }

    if (lines.length === 0) {
      errors.push(`Order ${orderNo}: no valid line items.`);
      continue;
    }

    const money = {
      shipping: toNumber(get("shipping_charge_incvat")),
      coupon: toNumber(get("coupon_discount_incvat")),
      platform: toNumber(get("platform_discount_incvat")),
      member: toNumber(get("member_discount_incvat")),
      point: toNumber(get("point_discount_incvat")),
    };

    const { grandTotal } = totalFor(lines, money);
    linesByOrderNo.set(orderNo, lines);

    orderPayload.push({
      order_no: orderNo,
      external_order_id: get("external_order_id") || null,
      order_date: get("order_date"),
      order_time: get("order_time") || null,
      channel: get("channel"),
      branch_id: branchCode ? (byBranch.get(branchCode) ?? null) : null,
      customer_name: get("customer_name"),
      customer_phone: get("customer_phone") || null,
      customer_tax_id: get("customer_tax_id") || null,
      member_id: get("member_id") || null,
      ship_line1: get("ship_line1") || null,
      ship_line2: get("ship_line2") || null,
      ship_subdistrict: subdistrict || null,
      ship_district: district || null,
      ship_province: province || null,
      ship_postcode: postcode || null,
      status: asStatus(statusRaw),
      payment_method: get("payment_method") || null,
      promotion_id: get("promotion_id") || null,
      tracking_no: get("tracking_no") || null,
      shipping_charge_incvat: money.shipping,
      coupon_discount_incvat: money.coupon,
      platform_discount_incvat: money.platform,
      member_discount_incvat: money.member,
      point_discount_incvat: money.point,
      point_redeem: Math.round(toNumber(get("point_redeem"))),
      grand_total_incvat: grandTotal,
    });
  }

  if (errors.length > 0) {
    return { ok: false, orders: 0, lines: 0, errors: errors.slice(0, 25) };
  }

  // Members in the file become customer rows, so an imported sale is as
  // linked to the customer database as a keyed one.
  const members = new Map<string, Partial<CustomerRow>>();
  for (const order of orderPayload) {
    if (!order.member_id) continue;
    members.set(order.member_id, {
      member_id: order.member_id,
      name: order.customer_name ?? "",
      phone: order.customer_phone ?? null,
      tax_id: order.customer_tax_id ?? null,
      addr_line1: order.ship_line1 ?? null,
      addr_line2: order.ship_line2 ?? null,
      subdistrict: order.ship_subdistrict ?? null,
      district: order.ship_district ?? null,
      province: order.ship_province ?? null,
      postcode: order.ship_postcode ?? null,
    });
  }

  if (members.size > 0) {
    const { error } = await supabase
      .from("customers")
      .upsert([...members.values()], { onConflict: "member_id" });
    if (error) return { ok: false, orders: 0, lines: 0, errors: [`Customers: ${error.message}`] };
  }

  const { data: inserted, error: orderError } = await supabase
    .from("sales_orders")
    .insert(orderPayload)
    .select("id, order_no");

  if (orderError) {
    return { ok: false, orders: 0, lines: 0, errors: [orderError.message] };
  }

  const idByOrderNo = new Map((inserted ?? []).map((o) => [o.order_no, o.id]));
  const linePayload: Partial<SalesOrderLineRow>[] = [];

  for (const [orderNo, lines] of linesByOrderNo) {
    const orderId = idByOrderNo.get(orderNo);
    if (!orderId) continue;
    const { lineTotals } = totalFor(lines, { shipping: 0, coupon: 0, platform: 0, member: 0, point: 0 });
    lines.forEach((line, index) => {
      const product = bySku.get(line.sku)!;
      linePayload.push({
        sales_order_id: orderId,
        line_no: index + 1,
        product_id: product.id,
        sku: line.sku,
        product_name: product.product_name,
        quantity: line.quantity,
        rrp_price_incvat: line.rrp,
        unit_price_incvat: line.price,
        product_discount_incvat: 0,
        line_total_incvat: lineTotals[index] ?? 0,
        unit_cost_exvat: product.standard_cost_exvat,
      });
    });
  }

  const { error: lineError } = await supabase.from("sales_order_lines").insert(linePayload);

  if (lineError) {
    await supabase
      .from("sales_orders")
      .delete()
      .in("id", [...idByOrderNo.values()]);
    return { ok: false, orders: 0, lines: 0, errors: [`Lines: ${lineError.message}. Nothing was imported.`] };
  }

  revalidatePath("/execution/sales");
  revalidatePath("/dashboard");
  return { ok: true, orders: orderPayload.length, lines: linePayload.length, errors: [] };
}
