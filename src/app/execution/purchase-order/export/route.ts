import { buildCsv } from "@/lib/csv";
import { getPurchaseOrders } from "@/features/purchasing/services/purchasing.service";

/**
 * GET /execution/purchase-order/export?from=&to=&supplier=&product=&poStatus=&receiveStatus=&search=
 *
 * Downloads exactly the orders the screen is showing — same filters, same
 * function, so the file and the page can never disagree about what
 * "July, Siam Beans, still open" means.
 *
 * ONE ROW PER LINE, with the header values repeated on every row of an
 * order. Repetition is the right call for a file people open in Excel and
 * immediately sort or pivot: blank continuation cells look tidy until the
 * first sort, after which every line has lost the order it belonged to.
 * The order number is on every row either way, so grouping back up is a
 * single operation.
 */

const COLUMNS = [
  "po_no",
  "order_date",
  "expected_date",
  "received_date",
  "supplier_code",
  "supplier_name",
  "payment_terms_days",
  "po_status",
  "receive_status",
  "derived_receive_status",
  "from_psi",
  "line_no",
  "sku",
  "product_name",
  "unit",
  "category_code",
  "quantity_ordered",
  "quantity_received",
  "quantity_returned",
  "quantity_net",
  "variance",
  "unit_cost_exvat",
  "line_total_exvat",
  "order_goods_exvat",
  "order_freight_exvat",
  "order_duty_exvat",
  "order_other_exvat",
  "order_total_exvat",
  "order_return_value_exvat",
  "currency",
  "note",
] as const;

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const filter = {
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    supplier: params.get("supplier") ?? undefined,
    product: params.get("product") ?? undefined,
    poStatus: params.get("poStatus") ?? undefined,
    receiveStatus: params.get("receiveStatus") ?? undefined,
    search: params.get("search") ?? undefined,
  };

  const orders = await getPurchaseOrders(filter);

  if (orders.readiness !== "ok") {
    return new Response(`Cannot export: ${orders.message ?? orders.readiness}`, { status: 409 });
  }

  const rows: (string | number)[][] = [];

  for (const po of orders.rows) {
    // An order with no lines still gets a row. Dropping it would hide a
    // data problem from the export that is meant to reveal it.
    const lines = po.lines.length > 0 ? po.lines : [undefined];

    for (const line of lines) {
      rows.push([
        po.po_no,
        po.order_date,
        po.expected_date ?? "",
        po.received_date ?? "",
        po.supplierCode,
        po.supplierName,
        po.payment_terms_days,
        po.po_status,
        po.receive_status,
        po.derivedReceiveStatus,
        po.fromPsi ? "yes" : "no",
        line?.line_no ?? "",
        line?.sku ?? "",
        line?.productName ?? "",
        line?.unitCode ?? "",
        line?.categoryCode ?? "",
        line?.quantity_ordered ?? "",
        line?.quantity_received ?? "",
        line?.returned ?? "",
        line?.netReceived ?? "",
        line?.variance ?? "",
        line?.unit_cost_exvat ?? "",
        line?.lineTotalExVat ?? "",
        po.goodsExVat,
        po.freight_cost_exvat,
        po.duty_cost_exvat,
        po.other_cost_exvat,
        po.totalExVat,
        po.returnValueExVat,
        po.currency,
        po.note ?? "",
      ]);
    }
  }

  const csv = buildCsv([...COLUMNS], rows);

  const range = [filter.from, filter.to].filter(Boolean).join("_to_");
  const suffix = range ? `-${range}` : "";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-purchase-orders${suffix}.csv"`,
    },
  });
}
