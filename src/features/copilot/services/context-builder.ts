import "server-only";
import type { AgentId } from "@/domain/plans/plan.types";
import { listSalesOrders } from "@/features/sales/services/sales.repository";
import { listPurchaseOrders } from "@/features/purchasing/services/purchasing.repository";
import { getCostingViewModel } from "@/features/costing/services/costing.service";
import { listCampaigns } from "@/features/campaigns/services/campaign.repository";
import { getStockLevels } from "@/features/inventory/services/inventory.repository";
import { listAllProducts } from "@/features/products/services/product.repository";
import { listSuppliers } from "@/features/suppliers/services/supplier.repository";
import { roas } from "@/domain/marketing/roas.calc";

export interface AdvisorContext {
  agentId: AgentId;
  /** false means there's no real data model to ground a finding in yet (CHRO, CTO). */
  hasData: boolean;
  /** Pre-formatted plain-text facts embedded directly into the LLM prompt. */
  summary: string;
}

const NO_DATA_SUMMARY =
  "No data source is connected for this function yet — this module hasn't been built in EBOS.";

async function buildCfoContext(companyId: string): Promise<string> {
  const [orders, costing] = await Promise.all([
    listSalesOrders(companyId),
    getCostingViewModel(companyId),
  ]);

  const fulfilled = orders.filter((o) => o.status === "fulfilled");
  const revenueExVat = fulfilled.reduce((sum, o) => sum + o.totals.subtotalExVat, 0);

  const avgMarginPct =
    costing.lines.length > 0
      ? costing.lines.reduce((sum, l) => sum + (l.marginPct ?? 0), 0) / costing.lines.filter((l) => l.marginPct !== null).length
      : null;

  const negativeMargin = costing.lines.filter((l) => (l.marginPct ?? 0) < 0);

  return [
    `Fulfilled sales orders: ${fulfilled.length} (of ${orders.length} total).`,
    `Revenue, ex-VAT: ${revenueExVat.toFixed(2)} THB.`,
    avgMarginPct !== null ? `Average gross margin across costed products: ${avgMarginPct.toFixed(1)}%.` : "No costed products yet, margin cannot be computed.",
    negativeMargin.length > 0
      ? `${negativeMargin.length} product(s) are selling at a NEGATIVE margin: ${negativeMargin.map((l) => `${l.productName} (${l.marginPct?.toFixed(1)}%)`).join(", ")}.`
      : "",
    costing.uncostedProducts.length > 0
      ? `${costing.uncostedProducts.length} active product(s) have no cost entry yet, so their true margin is unknown.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

async function buildCooContext(companyId: string): Promise<string> {
  const [products, stockLevels, purchaseOrders, salesOrders] = await Promise.all([
    listAllProducts(companyId),
    getStockLevels(companyId),
    listPurchaseOrders(companyId),
    listSalesOrders(companyId),
  ]);

  const active = products.filter((p) => p.status === "active");
  const outOfStock = active.filter((p) => (stockLevels.get(p.id) ?? 0) <= 0);
  const lowStock = active.filter((p) => {
    const s = stockLevels.get(p.id) ?? 0;
    return s > 0 && s < 10;
  });
  const inTransit = purchaseOrders.filter((o) => o.status === "ordered");
  const pendingFulfillment = salesOrders.filter((o) => o.status === "confirmed");

  return [
    `${active.length} active products, ${outOfStock.length} out of stock, ${lowStock.length} low stock (<10 units).`,
    outOfStock.length > 0 ? `Out of stock: ${outOfStock.slice(0, 5).map((p) => p.sku).join(", ")}${outOfStock.length > 5 ? "…" : ""}.` : "",
    inTransit.length > 0 ? `${inTransit.length} purchase order(s) ordered but not yet received.` : "No purchase orders currently in transit.",
    pendingFulfillment.length > 0 ? `${pendingFulfillment.length} confirmed sales order(s) awaiting fulfillment.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

async function buildCmoContext(companyId: string): Promise<string> {
  const campaigns = await listCampaigns(companyId);
  if (campaigns.length === 0) return "No marketing campaigns have been logged yet.";

  const totalSpend = campaigns.reduce((sum, c) => sum + c.spend, 0);
  const totalRevenue = campaigns.reduce((sum, c) => sum + c.attributed_revenue, 0);
  const overallRoas = roas(totalRevenue, totalSpend);

  const ranked = [...campaigns]
    .map((c) => ({ ...c, r: roas(c.attributed_revenue, c.spend) }))
    .filter((c) => c.r !== null)
    .sort((a, b) => (b.r ?? 0) - (a.r ?? 0));
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const underperforming = ranked.filter((c) => (c.r ?? 0) < 1);

  return [
    `${campaigns.length} campaigns logged. Total spend: ${totalSpend.toFixed(2)} THB, attributed revenue: ${totalRevenue.toFixed(2)} THB, overall ROAS: ${overallRoas !== null ? `${overallRoas.toFixed(2)}x` : "n/a"}.`,
    best ? `Best performer: "${best.name}" (${best.channel}) at ${best.r?.toFixed(2)}x ROAS.` : "",
    worst && worst.id !== best?.id ? `Weakest: "${worst.name}" (${worst.channel}) at ${worst.r?.toFixed(2)}x ROAS.` : "",
    underperforming.length > 0 ? `${underperforming.length} campaign(s) are under 1x ROAS (losing money on attributed basis).` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

async function buildCdoContext(companyId: string): Promise<string> {
  const [products, suppliers, costing] = await Promise.all([
    listAllProducts(companyId),
    listSuppliers(companyId),
    getCostingViewModel(companyId),
  ]);

  const missingBarcode = products.filter((p) => !p.barcode);
  const missingCode = suppliers.filter((s) => !s.code);

  return [
    `${products.length} products, ${suppliers.length} suppliers on file.`,
    `${costing.uncostedProducts.length} active product(s) have no cost entry.`,
    missingBarcode.length > 0 ? `${missingBarcode.length} product(s) are missing a barcode.` : "",
    missingCode.length > 0 ? `${missingCode.length} supplier(s) are missing a supplier code.` : "",
    missingBarcode.length === 0 && missingCode.length === 0 && costing.uncostedProducts.length === 0
      ? "No data quality gaps detected in the catalog."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

async function buildCeoContext(companyId: string): Promise<string> {
  const [cfo, coo, cmo] = await Promise.all([
    buildCfoContext(companyId),
    buildCooContext(companyId),
    buildCmoContext(companyId),
  ]);
  return `Finance summary: ${cfo} Operations summary: ${coo} Marketing summary: ${cmo}`;
}

export async function buildAdvisorContext(companyId: string, agentId: AgentId): Promise<AdvisorContext> {
  switch (agentId) {
    case "cfo":
      return { agentId, hasData: true, summary: await buildCfoContext(companyId) };
    case "coo":
      return { agentId, hasData: true, summary: await buildCooContext(companyId) };
    case "cmo":
      return { agentId, hasData: true, summary: await buildCmoContext(companyId) };
    case "cdo":
      return { agentId, hasData: true, summary: await buildCdoContext(companyId) };
    case "ceo":
      return { agentId, hasData: true, summary: await buildCeoContext(companyId) };
    case "chro":
    case "cto":
      return { agentId, hasData: false, summary: NO_DATA_SUMMARY };
  }
}
