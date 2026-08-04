import { buildCsv } from "@/lib/csv";

/**
 * GET /costing/import/template — blank import template with example rows.
 * sku must match an existing product; supplier (optional) matches an
 * existing supplier by name.
 */
export function GET(): Response {
  const csv = buildCsv(
    ["sku", "purchase_cost", "freight_cost", "duty_cost", "handling_cost", "overhead_cost", "supplier"],
    [
      ["SKU-001", "60.00", "8.00", "0.00", "4.00", "6.00", "Example Supplier Co."],
      ["SKU-002", "120.00", "15.00", "0.00", "8.00", "12.00", ""],
    ]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-costing-template.csv"',
    },
  });
}
