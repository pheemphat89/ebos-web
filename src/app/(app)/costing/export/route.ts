import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { getCostingViewModel } from "@/features/costing/services/costing.service";
import { buildCsv } from "@/lib/csv";

/** GET /costing/export — latest cost snapshot per product with computed landed cost and margin. */
export async function GET(): Promise<Response> {
  const { companyId } = await requireCompanySession();
  const { lines } = await getCostingViewModel(companyId);

  const csv = buildCsv(
    [
      "sku", "product", "supplier", "purchase_cost", "freight_cost", "duty_cost",
      "handling_cost", "overhead_cost", "landed_cost", "selling_price", "margin_pct",
      "unit_profit", "costed_at",
    ],
    lines.map((l) => [
      l.sku,
      l.productName,
      l.supplierName,
      l.purchaseCost.toFixed(2),
      l.freightCost.toFixed(2),
      l.dutyCost.toFixed(2),
      l.handlingCost.toFixed(2),
      l.overheadCost.toFixed(2),
      l.landedCost.toFixed(2),
      l.sellingPrice?.toFixed(2) ?? "",
      l.marginPct?.toFixed(1) ?? "",
      l.unitProfit?.toFixed(2) ?? "",
      l.costedAt.slice(0, 10),
    ])
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-costing-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
