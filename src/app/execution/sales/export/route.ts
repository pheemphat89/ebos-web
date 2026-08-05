import { buildCsv } from "@/lib/csv";
import { SALES_ATTRS } from "@/features/sales/types/sales-attrs";
import { getSalesOrders } from "@/features/sales/services/sales.service";
import { getLookups } from "@/features/catalog/services/catalog.service";

/**
 * GET /execution/sales/export?from=&to=&status=&channel=&search=
 *
 * Downloads exactly the orders the screen is showing — same filters, same
 * function, so the file and the page can never disagree about what "July,
 * delivered, Shopee" means.
 *
 * Columns and row shape match the import template: order-level values on
 * the first row of each order, blank on its continuation rows. That makes
 * the export a valid input to the importer, which is what lets someone
 * pull a period out, correct it in Excel and put it back.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const filter = {
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    status: params.get("status") ?? undefined,
    channel: params.get("channel") ?? undefined,
    search: params.get("search") ?? undefined,
  };

  const [orders, lookups] = await Promise.all([getSalesOrders(filter), getLookups()]);

  if (orders.readiness !== "ok") {
    return new Response(`Cannot export: ${orders.message ?? orders.readiness}`, { status: 409 });
  }

  const branchCode = new Map(lookups.branches.map((b) => [b.id, b.code]));

  const value = (
    order: (typeof orders.rows)[number],
    line: (typeof orders.rows)[number]["lines"][number] | undefined,
    key: string
  ): string | number => {
    switch (key) {
      case "branch_code":
        return branchCode.get(order.branch_id ?? "") ?? "";
      case "order_time":
        return order.order_time?.slice(0, 5) ?? "";
      case "sku":
        return line?.sku ?? "";
      case "quantity":
        return line?.quantity ?? "";
      case "rrp_price_incvat":
        return line?.rrp_price_incvat ?? "";
      case "unit_price_incvat":
        return line?.unit_price_incvat ?? "";
      case "line_total_incvat":
        return line?.line_total_incvat ?? "";
      default: {
        const raw = (order as unknown as Record<string, unknown>)[key];
        return raw === null || raw === undefined ? "" : String(raw);
      }
    }
  };

  const rows: (string | number)[][] = [];

  for (const order of orders.rows) {
    // An order with no lines still gets one row. Dropping it would make a
    // data problem disappear from the export that is meant to reveal it.
    const lines = order.lines.length > 0 ? order.lines : [undefined];

    lines.forEach((line, index) => {
      rows.push(
        SALES_ATTRS.map((attr) => {
          if (attr.scope === "order" && index > 0) {
            return attr.key === "order_no" ? order.order_no : "";
          }
          return value(order, line, attr.key);
        })
      );
    });
  }

  const csv = buildCsv(
    SALES_ATTRS.map((a) => a.key),
    rows
  );

  const range = [filter.from, filter.to].filter(Boolean).join("_to_");
  const suffix = range ? `-${range}` : "";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-sales${suffix}.csv"`,
    },
  });
}
