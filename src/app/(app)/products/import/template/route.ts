import { buildCsv } from "@/lib/csv";

/**
 * GET /products/import/template — blank import template with example rows.
 * Static content: headers match importProductsAction's expectations
 * exactly, and the two example rows show the formats (dates YYYY-MM-DD,
 * inventory model FIFO/FEFO/LIFO/AVERAGE).
 */
export function GET(): Response {
  const csv = buildCsv(
    ["sku", "barcode", "name", "category", "division", "unit", "inventory_model", "mfd", "exp", "selling_price"],
    [
      ["SKU-001", "8850000000001", "Example product A", "Category A", "Division 1", "pcs", "FIFO", "", "", "100.00"],
      ["SKU-002", "8850000000002", "Example product B (perishable)", "Category B", "Division 1", "bag", "FEFO", "2026-08-01", "2027-02-01", "250.00"],
    ]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-products-template.csv"',
    },
  });
}
