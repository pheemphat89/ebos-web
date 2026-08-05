import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { deriveReceiveStatus, varianceOf, type LineVariance } from "../types/receiving";
import type {
  PsiPlanWeekRow,
  PurchaseOrderCommentRow,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
  PurchaseReturnRow,
  SupplierRow,
} from "@/database/types/database.types";

/**
 * Purchase orders, with everything the receiving desk needs on the same
 * row: what was ordered, what turned up, what went back, and what anyone
 * said about it.
 *
 * This is also the second half of the link the PSI spec asks for. PSI
 * reads purchase_orders directly, so an order raised anywhere shows up in
 * its P column without a sync step; the `fromPsi` flag makes the reverse
 * visible — the drafts PSI creates land here as ordinary purchase orders,
 * marked with where they came from.
 */

export interface PurchaseOrderLineView extends PurchaseOrderLineRow {
  sku: string;
  productName: string;
  unitCode: string;
  categoryCode: string;
  lineTotalExVat: number;
  /** Ordered minus received. Negative when the supplier over-shipped. */
  outstanding: number;
  variance: LineVariance;
  /** Sum of returns raised against this line. */
  returned: number;
  /** Received less returned — the quantity that actually stayed. */
  netReceived: number;
}

export interface PurchaseReturnView extends PurchaseReturnRow {
  sku: string;
  productName: string;
  valueExVat: number;
}

export interface PurchaseOrderView extends PurchaseOrderRow {
  supplierCode: string;
  supplierName: string;
  lines: PurchaseOrderLineView[];
  returns: PurchaseReturnView[];
  comments: PurchaseOrderCommentRow[];
  /** Lines only, before freight and duty. */
  goodsExVat: number;
  landedCostExVat: number;
  totalExVat: number;
  quantityOrdered: number;
  quantityReceived: number;
  quantityReturned: number;
  returnValueExVat: number;
  /**
   * What the line quantities say the status should be, ignoring what is
   * stored. Shown beside the stored value so a document left on the wrong
   * status after a late delivery is visible rather than trusted.
   */
  derivedReceiveStatus: PurchaseOrderRow["receive_status"];
  /** True when a PSI plan row points at this order. */
  fromPsi: boolean;
  /** Lines cannot be changed once goods have arrived against them. */
  linesEditable: boolean;
}

export interface PurchaseFilter {
  from?: string;
  to?: string;
  supplier?: string;
  product?: string;
  poStatus?: string;
  receiveStatus?: string;
  search?: string;
}

export interface PurchaseOrderList {
  rows: PurchaseOrderView[];
  suppliers: SupplierRow[];
  products: { id: string; sku: string; name: string; unitCode: string; costExVat: number; supplierId: string | null }[];
  totalExVat: number;
  openCount: number;
  varianceCount: number;
  readiness: DataReadiness;
  message: string | null;
  /**
   * Whether the two tables from schema-05-purchasing.sql exist.
   *
   * Deliberately NOT folded into `readiness`. Orders, lines, receiving and
   * every total come from schema-01; a list that blanked itself because
   * the returns table is missing would hide data it can read perfectly
   * well. What is genuinely unavailable is recording a return or a
   * comment, so those two tabs say so instead of failing on save.
   */
  extrasReady: boolean;
  extrasMessage: string | null;
}

export async function getPurchaseOrders(filter: PurchaseFilter = {}): Promise<PurchaseOrderList> {
  const [orders, lines, suppliers, products, plans, returns, comments] = await Promise.all([
    fetchAll<PurchaseOrderRow>("purchase_orders"),
    fetchAll<PurchaseOrderLineRow>("purchase_order_lines"),
    fetchAll<SupplierRow>("suppliers"),
    getProducts(),
    fetchAll<PsiPlanWeekRow>("psi_plan_weeks"),
    fetchAll<PurchaseReturnRow>("purchase_returns"),
    fetchAll<PurchaseOrderCommentRow>("purchase_order_comments"),
  ]);

  /**
   * psi_plan_weeks, purchase_returns and purchase_order_comments are
   * deliberately left out of the readiness check. They come from
   * schema-04 and schema-05; a database that has only had the core schema
   * applied should still list its purchase orders rather than report the
   * whole screen as broken over a badge and an empty comment thread.
   */
  const state = worst(orders, lines, suppliers, {
    readiness: products.readiness,
    message: products.message,
  });

  const extrasReady = returns.readiness === "ok" && comments.readiness === "ok";
  const extrasMessage =
    extrasReady || state.readiness !== "ok" ? null : (returns.message ?? comments.message);

  const supplierById = new Map(suppliers.rows.map((s) => [s.id, s]));
  const productById = new Map(products.rows.map((p) => [p.id, p]));

  const psiLinked = new Set(
    plans.rows.map((plan) => plan.purchase_order_id).filter((id): id is string => Boolean(id))
  );

  const linesByOrder = new Map<string, PurchaseOrderLineRow[]>();
  for (const line of lines.rows) {
    const bucket = linesByOrder.get(line.purchase_order_id);
    if (bucket) bucket.push(line);
    else linesByOrder.set(line.purchase_order_id, [line]);
  }

  const returnsByOrder = new Map<string, PurchaseReturnRow[]>();
  const returnedByLine = new Map<string, number>();
  for (const row of returns.rows) {
    // A rejected return never happened as far as stock is concerned — the
    // supplier refused it and the goods stayed here.
    if (row.status !== "rejected") {
      returnedByLine.set(
        row.purchase_order_line_id,
        (returnedByLine.get(row.purchase_order_line_id) ?? 0) + row.quantity
      );
    }
    const bucket = returnsByOrder.get(row.purchase_order_id);
    if (bucket) bucket.push(row);
    else returnsByOrder.set(row.purchase_order_id, [row]);
  }

  const commentsByOrder = new Map<string, PurchaseOrderCommentRow[]>();
  for (const row of comments.rows) {
    const bucket = commentsByOrder.get(row.purchase_order_id);
    if (bucket) bucket.push(row);
    else commentsByOrder.set(row.purchase_order_id, [row]);
  }

  const all = orders.rows
    .slice()
    .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.po_no.localeCompare(a.po_no))
    .map((po) => {
      const supplier = supplierById.get(po.supplier_id);
      const poLines = (linesByOrder.get(po.id) ?? [])
        .sort((a, b) => a.line_no - b.line_no)
        .map((line) => {
          const product = productById.get(line.product_id);
          const returned = returnedByLine.get(line.id) ?? 0;
          return {
            ...line,
            sku: product?.sku ?? "",
            productName: product?.product_name ?? "",
            unitCode: product?.unit_code ?? "",
            categoryCode: product?.category_code ?? "",
            // Rounded per line and then summed, as everywhere else: the
            // document total has to be the sum of the figures printed on it.
            lineTotalExVat: round2(line.quantity_ordered * line.unit_cost_exvat),
            outstanding: line.quantity_ordered - line.quantity_received,
            variance: varianceOf({ ordered: line.quantity_ordered, received: line.quantity_received }),
            returned,
            netReceived: line.quantity_received - returned,
          };
        });

      const poReturns = (returnsByOrder.get(po.id) ?? [])
        .sort((a, b) => b.return_date.localeCompare(a.return_date))
        .map((row) => {
          const product = productById.get(row.product_id);
          return {
            ...row,
            sku: product?.sku ?? "",
            productName: product?.product_name ?? "",
            valueExVat: round2(row.quantity * row.unit_cost_exvat),
          };
        });

      const goodsExVat = poLines.reduce((sum, line) => sum + line.lineTotalExVat, 0);
      const landedCostExVat = po.freight_cost_exvat + po.duty_cost_exvat + po.other_cost_exvat;

      return {
        ...po,
        supplierCode: supplier?.code ?? "",
        supplierName: supplier?.name ?? "",
        lines: poLines,
        returns: poReturns,
        comments: (commentsByOrder.get(po.id) ?? []).sort((a, b) =>
          a.created_at.localeCompare(b.created_at)
        ),
        goodsExVat,
        landedCostExVat,
        totalExVat: round2(goodsExVat + landedCostExVat),
        quantityOrdered: poLines.reduce((sum, line) => sum + line.quantity_ordered, 0),
        quantityReceived: poLines.reduce((sum, line) => sum + line.quantity_received, 0),
        quantityReturned: poLines.reduce((sum, line) => sum + line.returned, 0),
        returnValueExVat: round2(
          poReturns
            .filter((r) => r.status !== "rejected")
            .reduce((sum, r) => sum + r.valueExVat, 0)
        ),
        derivedReceiveStatus: deriveReceiveStatus(
          poLines.map((l) => ({ ordered: l.quantity_ordered, received: l.quantity_received })),
          po.po_status === "closed"
        ),
        fromPsi: psiLinked.has(po.id),
        // Rewriting what was ordered after goods have arrived against it
        // destroys the only record of the discrepancy the receiving desk
        // is trying to resolve.
        linesEditable: poLines.every((l) => l.quantity_received === 0) && po.po_status !== "cancelled",
      };
    });

  /**
   * Filtering happens here rather than in the query, for the reason given
   * in database/services/query.ts: one filtering implementation, in one
   * language, beats a marginal transfer saving on a dataset this size and
   * the two dialects eventually disagreeing about what "supplier" means.
   */
  const search = filter.search?.trim().toLowerCase() ?? "";
  const rows = all.filter((po) => {
    // ISO dates, so a string compare is a date compare. Both bounds are
    // inclusive: someone who types 1-31 July means July.
    if (filter.from && po.order_date < filter.from) return false;
    if (filter.to && po.order_date > filter.to) return false;
    if (filter.supplier && filter.supplier !== "all" && po.supplierCode !== filter.supplier) return false;
    if (filter.poStatus && filter.poStatus !== "all" && po.po_status !== filter.poStatus) return false;
    if (filter.receiveStatus && filter.receiveStatus !== "all" && po.receive_status !== filter.receiveStatus) {
      return false;
    }
    // Filtering by product keeps the WHOLE order, not just the matching
    // line. A purchase order is one document with one delivery and one
    // invoice; showing a slice of it would put a total on screen that
    // matches nothing the supplier ever sent.
    if (filter.product && filter.product !== "all" && !po.lines.some((l) => l.sku === filter.product)) {
      return false;
    }
    if (search) {
      const haystack = [
        po.po_no,
        po.supplierName,
        po.supplierCode,
        po.note,
        ...po.lines.map((l) => `${l.sku} ${l.productName}`),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  return {
    rows,
    suppliers: suppliers.rows.slice().sort((a, b) => a.code.localeCompare(b.code)),
    products: products.rows
      .filter((p) => p.status === "active")
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.product_name,
        unitCode: p.unit_code,
        costExVat: p.standard_cost_exvat,
        supplierId: p.supplier_id,
      })),
    // Cancelled orders are listed but never totalled — the row records
    // that a commitment was withdrawn, and adding it to committed spend
    // says the opposite.
    totalExVat: round2(
      rows.filter((po) => po.po_status !== "cancelled").reduce((sum, po) => sum + po.totalExVat, 0)
    ),
    openCount: rows.filter(
      (po) => po.po_status !== "cancelled" && po.receive_status !== "complete"
    ).length,
    varianceCount: rows.filter(
      (po) => po.receive_status === "over" || po.receive_status === "short" || po.returns.length > 0
    ).length,
    readiness: state.readiness,
    message: state.message,
    extrasReady,
    extrasMessage,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

