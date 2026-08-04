import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { listAllProducts, getAverageCosts } from "@/features/products/services/product.repository";
import { buildCsv } from "@/lib/csv";

/**
 * GET /products/export — downloads the full product master as CSV.
 * Column names intentionally match the import format, so an exported file
 * can be edited and re-imported without renaming headers. The extra
 * read-only columns (product_cost_avg, register/launch/eol dates, status)
 * are simply ignored by the importer.
 */
export async function GET(): Promise<Response> {
  const { companyId } = await requireCompanySession();
  const [products, avgCosts] = await Promise.all([
    listAllProducts(companyId),
    getAverageCosts(companyId),
  ]);

  const csv = buildCsv(
    [
      "sku", "barcode", "name", "category", "division", "unit", "inventory_model",
      "mfd", "exp", "selling_price", "product_cost_avg", "register_date",
      "launch_date", "eol_date", "status",
    ],
    products.map((p) => [
      p.sku,
      p.barcode,
      p.name,
      p.category,
      p.division,
      p.unit,
      p.inventory_model,
      p.mfd,
      p.exp,
      p.selling_price,
      avgCosts.has(p.id) ? avgCosts.get(p.id)!.toFixed(2) : "",
      p.created_at.slice(0, 10),
      p.launch_date,
      p.eol_date,
      p.status,
    ])
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-products-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
