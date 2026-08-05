import { buildCsv } from "@/lib/csv";
import { PRODUCT_ATTRS } from "@/features/catalog/types/product-attrs";
import { getProducts } from "@/features/catalog/services/catalog.service";

/**
 * GET /execution/product/export[?category=COFFEE]
 *
 * Columns come from PRODUCT_ATTRS in the same order as the template, so a
 * file exported here can be edited and uploaded straight back. An export
 * whose shape differs from the import it feeds is a round trip that only
 * works once.
 *
 * Lookups are written as codes rather than ids for the same reason the
 * template reads them that way — a spreadsheet a person edits should not
 * contain uuids.
 */
export async function GET(request: Request): Promise<Response> {
  const category = new URL(request.url).searchParams.get("category")?.trim() ?? "";

  const { rows, readiness, message } = await getProducts();

  if (readiness !== "ok") {
    return new Response(`Cannot export: ${message ?? readiness}`, { status: 409 });
  }

  const lookupByKey: Record<string, (p: (typeof rows)[number]) => string> = {
    category_code: (p) => p.category_code,
    division_code: (p) => p.division_code,
    unit_code: (p) => p.unit_code,
    supplier_code: (p) => p.supplier_code,
  };

  const selected = category
    ? rows.filter((p) => p.category_code.toUpperCase() === category.toUpperCase())
    : rows;

  const body = selected.map((p) =>
    PRODUCT_ATTRS.map((attr) => {
      const lookup = lookupByKey[attr.key];
      if (lookup) return lookup(p);
      if (attr.key === "is_premium") return p.is_premium ? "yes" : "no";
      const value = (p as unknown as Record<string, unknown>)[attr.key];
      return value === null || value === undefined ? "" : String(value);
    })
  );

  const csv = buildCsv(
    PRODUCT_ATTRS.map((a) => a.key),
    body
  );

  const suffix = category ? `-${category.toLowerCase()}` : "";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-products${suffix}.csv"`,
    },
  });
}
