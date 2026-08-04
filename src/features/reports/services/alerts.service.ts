import "server-only";
import { getStockLevels } from "@/features/inventory/services/inventory.repository";
import { listAllProducts } from "@/features/products/services/product.repository";
import { getCostingViewModel } from "@/features/costing/services/costing.service";
import { getFulfilmentSummary } from "./reports.service";
import { listCampaigns } from "@/features/campaigns/services/campaign.repository";
import { roas } from "@/domain/marketing/roas.calc";

export type AlertSeverity = "danger" | "warning";

export interface Alert {
  severity: AlertSeverity;
  messageEn: string;
  messageTh: string;
  href: string;
}

/**
 * Every alert here is a plain threshold check over data that already
 * exists — no new schema, no LLM call. Distinct from the AI Copilot
 * findings (which are natural-language and generated), this is a
 * deterministic rules engine, the more traditional half of "Alert Center."
 */
export async function getAlerts(companyId: string): Promise<Alert[]> {
  const [products, stockLevels, costing, fulfilment, campaigns] = await Promise.all([
    listAllProducts(companyId),
    getStockLevels(companyId),
    getCostingViewModel(companyId),
    getFulfilmentSummary(companyId),
    listCampaigns(companyId),
  ]);

  const alerts: Alert[] = [];

  const outOfStock = products.filter((p) => p.status === "active" && (stockLevels.get(p.id) ?? 0) <= 0);
  if (outOfStock.length > 0) {
    alerts.push({
      severity: "danger",
      messageEn: `${outOfStock.length} product${outOfStock.length === 1 ? " is" : "s are"} out of stock: ${outOfStock.slice(0, 3).map((p) => p.sku).join(", ")}${outOfStock.length > 3 ? "…" : ""}.`,
      messageTh: `สินค้า ${outOfStock.length} รายการหมดสต็อก: ${outOfStock.slice(0, 3).map((p) => p.sku).join(", ")}${outOfStock.length > 3 ? "…" : ""}`,
      href: "/inventory",
    });
  }

  const negativeMargin = costing.lines.filter((l) => (l.marginPct ?? 0) < 0);
  if (negativeMargin.length > 0) {
    alerts.push({
      severity: "danger",
      messageEn: `${negativeMargin.length} product${negativeMargin.length === 1 ? "" : "s"} selling at a loss: ${negativeMargin.slice(0, 3).map((l) => l.sku).join(", ")}${negativeMargin.length > 3 ? "…" : ""}.`,
      messageTh: `สินค้า ${negativeMargin.length} รายการขายขาดทุน: ${negativeMargin.slice(0, 3).map((l) => l.sku).join(", ")}${negativeMargin.length > 3 ? "…" : ""}`,
      href: "/costing",
    });
  }

  const longPending = fulfilment.pendingOrders.filter((o) => o.daysPending > 3);
  if (longPending.length > 0) {
    alerts.push({
      severity: "warning",
      messageEn: `${longPending.length} sales order${longPending.length === 1 ? "" : "s"} confirmed but unfulfilled for over 3 days.`,
      messageTh: `คำสั่งขาย ${longPending.length} รายการยืนยันแล้วแต่ยังไม่จัดส่งเกิน 3 วัน`,
      href: "/sales",
    });
  }

  const underperformingCampaigns = campaigns.filter((c) => {
    const r = roas(c.attributed_revenue, c.spend);
    return r !== null && r < 1;
  });
  if (underperformingCampaigns.length > 0) {
    alerts.push({
      severity: "warning",
      messageEn: `${underperformingCampaigns.length} campaign${underperformingCampaigns.length === 1 ? " is" : "s are"} under 1x ROAS.`,
      messageTh: `แคมเปญ ${underperformingCampaigns.length} รายการมี ROAS ต่ำกว่า 1 เท่า`,
      href: "/marketing",
    });
  }

  if (costing.uncostedProducts.length > 0) {
    alerts.push({
      severity: "warning",
      messageEn: `${costing.uncostedProducts.length} active product${costing.uncostedProducts.length === 1 ? " has" : "s have"} no cost entry yet.`,
      messageTh: `สินค้าที่ใช้งานอยู่ ${costing.uncostedProducts.length} รายการยังไม่มีข้อมูลต้นทุน`,
      href: "/costing",
    });
  }

  return alerts;
}
