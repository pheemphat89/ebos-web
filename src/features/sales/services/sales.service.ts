import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { getProducts, getLookups } from "@/features/catalog/services/catalog.service";
import type {
  BranchRow,
  CustomerRow,
  SalesOrderLineRow,
  SalesOrderRow,
  SalesOrderStatus,
} from "@/database/types/database.types";

/** A product as the line-item picker needs it: Category > Model > SKU. */
export interface PickerProduct {
  id: string;
  sku: string;
  product_name: string;
  model_name: string;
  category_code: string;
  category_name_en: string;
  category_name_th: string;
  unit_code: string;
  rrp_price_incvat: number;
  standard_cost_exvat: number;
  is_premium: boolean;
}

/** A member as the Member ID field needs it, to fill the customer section. */
export interface PickerCustomer {
  id: string;
  member_id: string;
  name: string;
  phone: string | null;
  tax_id: string | null;
  addr_line1: string | null;
  addr_line2: string | null;
  subdistrict: string | null;
  district: string | null;
  province: string | null;
  postcode: string | null;
}

export interface SalesFormData {
  products: PickerProduct[];
  customers: PickerCustomer[];
  branches: BranchRow[];
  readiness: DataReadiness;
  message: string | null;
}

/**
 * Everything the entry form needs, in one round trip.
 *
 * The product list is sent whole rather than searched over the network:
 * a catalogue this size is a few kilobytes, and a local list makes the
 * SKU search instant and the RRP lookup synchronous. Revisit when the
 * catalogue reaches the thousands, not before.
 */
export async function getSalesFormData(): Promise<SalesFormData> {
  const [products, lookups, customers] = await Promise.all([
    getProducts(),
    getLookups(),
    fetchAll<CustomerRow>("customers"),
  ]);

  const state = worst(
    { readiness: products.readiness, message: products.message },
    { readiness: lookups.readiness, message: lookups.message },
    customers
  );

  return {
    products: products.rows
      .filter((p) => p.status === "active")
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        product_name: p.product_name,
        model_name: p.model_name,
        category_code: p.category_code,
        category_name_en: p.category_name_en,
        category_name_th: p.category_name_th,
        unit_code: p.unit_code,
        rrp_price_incvat: p.rrp_price_incvat,
        standard_cost_exvat: p.standard_cost_exvat,
        is_premium: p.is_premium,
      })),
    customers: customers.rows
      .filter((c): c is CustomerRow & { member_id: string } => Boolean(c.member_id))
      .sort((a, b) => a.member_id.localeCompare(b.member_id))
      .map((c) => ({
        id: c.id,
        member_id: c.member_id,
        name: c.name,
        phone: c.phone,
        tax_id: c.tax_id,
        addr_line1: c.addr_line1,
        addr_line2: c.addr_line2,
        subdistrict: c.subdistrict,
        district: c.district,
        province: c.province,
        postcode: c.postcode,
      })),
    branches: lookups.branches,
    readiness: state.readiness,
    message: state.message,
  };
}

export interface SalesOrderView extends SalesOrderRow {
  lines: SalesOrderLineRow[];
  branch_code: string;
  /** Sum of the lines, for comparison against the stated grand total. */
  computed_total_incvat: number;
  units: number;
}

export interface SalesFilter {
  from?: string;
  to?: string;
  status?: string;
  channel?: string;
  search?: string;
}

/**
 * Whether an order contributes to revenue.
 *
 * The single definition every total on this screen uses, and the same one
 * the P&L applies. See src/features/pnl/services/pnl.service.ts.
 */
export function countsAsRevenue(order: { status: SalesOrderStatus }): boolean {
  return order.status !== "cancelled" && order.status !== "returned";
}

export interface SalesOrderList {
  rows: SalesOrderView[];
  /** Totals for the filtered set, not the page. */
  totalIncVat: number;
  /** Every order matching the filter, including cancelled and returned. */
  orderCount: number;
  /** Only the orders behind `totalIncVat`. */
  revenueOrderCount: number;
  unitCount: number;
  readiness: DataReadiness;
  message: string | null;
}

/**
 * Orders with their lines, filtered.
 *
 * Filtering happens here rather than in the query for the reason given in
 * database/services/query.ts: one filtering implementation, in one
 * language, is worth more than a marginal transfer saving on a dataset
 * this size.
 */
export async function getSalesOrders(filter: SalesFilter = {}): Promise<SalesOrderList> {
  const [orders, lines, lookups] = await Promise.all([
    fetchAll<SalesOrderRow>("sales_orders"),
    fetchAll<SalesOrderLineRow>("sales_order_lines"),
    getLookups(),
  ]);

  const state = worst(orders, lines, {
    readiness: lookups.readiness,
    message: lookups.message,
  });

  const linesByOrder = new Map<string, SalesOrderLineRow[]>();
  for (const line of lines.rows) {
    const bucket = linesByOrder.get(line.sales_order_id);
    if (bucket) bucket.push(line);
    else linesByOrder.set(line.sales_order_id, [line]);
  }

  const branchCode = new Map(lookups.branches.map((b) => [b.id, b.code]));
  const search = filter.search?.trim().toLowerCase() ?? "";

  const rows = orders.rows
    .filter((o) => {
      // Dates are ISO (YYYY-MM-DD), so a string compare is a date compare.
      // Both bounds are inclusive, because a user who types 1–31 July
      // means July, not July minus the last day.
      if (filter.from && o.order_date < filter.from) return false;
      if (filter.to && o.order_date > filter.to) return false;
      if (filter.status && filter.status !== "all" && o.status !== filter.status) return false;
      if (filter.channel && filter.channel !== "all" && o.channel !== filter.channel) return false;
      if (search) {
        const haystack = [o.order_no, o.customer_name, o.member_id, o.external_order_id, o.customer_phone]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.order_no.localeCompare(a.order_no))
    .map((o) => {
      const orderLines = (linesByOrder.get(o.id) ?? []).sort((a, b) => a.line_no - b.line_no);
      return {
        ...o,
        lines: orderLines,
        branch_code: branchCode.get(o.branch_id ?? "") ?? "",
        computed_total_incvat: orderLines.reduce((sum, l) => sum + l.line_total_incvat, 0),
        // Premium giveaways are excluded from units: counting a free tote
        // as a unit sold inflates volume and destroys average selling price.
        units: orderLines.reduce((sum, l) => sum + (l.unit_price_incvat > 0 ? l.quantity : 0), 0),
      };
    });

  return {
    rows,
    /**
     * Cancelled AND returned orders are listed but never counted.
     *
     * A cancelled order is a record that something did not happen. A
     * returned one is a sale that was reversed — the goods came back and
     * the money went with them — so it is not revenue either.
     *
     * Excluding only cancelled, as this did, put every returned order in
     * the header total while the P&L and every report left it out. The
     * two figures then differed by exactly the returned orders, which
     * looks like a rounding fault and is not one.
     */
    totalIncVat: rows.filter(countsAsRevenue).reduce((sum, o) => sum + (o.grand_total_incvat ?? 0), 0),
    orderCount: rows.length,
    revenueOrderCount: rows.filter(countsAsRevenue).length,
    unitCount: rows.filter(countsAsRevenue).reduce((sum, o) => sum + o.units, 0),
    readiness: state.readiness,
    message: state.message,
  };
}

/** Channels actually present in the data, for the filter dropdown. */
export function channelsIn(rows: SalesOrderView[]): string[] {
  return [...new Set(rows.map((r) => r.channel))].sort();
}

export const ALL_STATUSES: readonly SalesOrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];
