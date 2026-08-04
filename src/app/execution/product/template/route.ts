import { buildCsv } from "@/lib/csv";
import { PRODUCT_ATTRS } from "@/features/product/types/product";

/**
 * GET /execution/product/template
 *
 * Generated from PRODUCT_ATTRS rather than hand-written, which is what
 * satisfies "template should follow the attributes, and update when they
 * do" — adding a field to the definition changes this file's output with
 * no edit here.
 *
 * Two rows: a header row of keys, then one example showing the expected
 * format of each type.
 */
export function GET(): Response {
  const headers = PRODUCT_ATTRS.map((a) => a.key);

  const example = PRODUCT_ATTRS.map((a) => {
    switch (a.kind) {
      case "number":
        return a.key === "rrp_price" ? "350.00" : "210.00";
      case "date":
        return a.key === "exp" ? "2027-02-01" : "2026-08-01";
      case "select":
        return a.options?.[0] ?? "";
      default:
        return a.placeholder ?? `Example ${a.labelEn.toLowerCase()}`;
    }
  });

  const csv = buildCsv(headers, [example]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-product-template.csv"',
    },
  });
}
