import { buildCsv } from "@/lib/csv";
import { PRODUCT_ATTRS } from "@/features/catalog/types/product-attrs";

/**
 * GET /execution/product/template
 *
 * Built from PRODUCT_ATTRS rather than hand-written, so the template
 * cannot fall behind the attribute list — adding a field there changes
 * this download with no edit here.
 *
 * The single example row is a real product from the seed, which means a
 * user can upload the template unchanged and get a valid (if duplicate)
 * import rather than a wall of type errors.
 */
export function GET(): Response {
  const csv = buildCsv(
    PRODUCT_ATTRS.map((a) => a.key),
    [PRODUCT_ATTRS.map((a) => a.example)]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-product-template.csv"',
    },
  });
}
