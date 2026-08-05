import { buildCsv } from "@/lib/csv";
import { SALES_ATTRS } from "@/features/sales/types/sales-attrs";

/**
 * GET /execution/sales/template
 *
 * Built from SALES_ATTRS, so the template cannot fall behind the
 * attribute list — add a field there and this download changes with no
 * edit here.
 *
 * TWO example rows, deliberately. One order with two line items is the
 * only way a template can demonstrate the shape the importer expects:
 * order-level columns filled on the first row and left BLANK on the
 * second, line columns filled on both. A single-row example would leave
 * every user to guess, and most would guess "repeat everything" — which
 * is how two rows of one order end up disagreeing about the shipping
 * charge.
 */
export function GET(): Response {
  const first = SALES_ATTRS.map((attr) => attr.example);

  const second = SALES_ATTRS.map((attr) => {
    // order_no repeats: it is the key that groups the rows together.
    if (attr.key === "order_no") return attr.example;
    if (attr.scope === "order") return "";
    switch (attr.key) {
      case "sku":
        return "TEA-JAS-100";
      case "quantity":
        return "1";
      case "rrp_price_incvat":
        return "280.00";
      case "unit_price_incvat":
        return "280.00";
      case "line_total_incvat":
        return "280.00";
      default:
        return "";
    }
  });

  const csv = buildCsv(
    SALES_ATTRS.map((a) => a.key),
    [first, second]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-sales-template.csv"',
    },
  });
}
