import type { ModuleId } from "@/domain/plans/plan.types";
import type { Locale } from "@/lib/i18n/dictionary";

export interface ModuleCopy {
  id: ModuleId;
  name: string;
}

/**
 * Marketing copy only — plan gating still reads from PLAN_CATALOG
 * (domain/plans). This is just display names for the "what it does" grid.
 */
const MODULE_COPY_BY_LOCALE: Record<Locale, readonly ModuleCopy[]> = {
  en: [
    { id: "sales", name: "Sales & forecast" },
    { id: "inventory", name: "Inventory & warehouse" },
    { id: "crm", name: "CRM & customer service" },
    { id: "marketing", name: "Marketing & ads" },
    { id: "operations", name: "Operations efficiency" },
    { id: "hr", name: "HR & people" },
    { id: "purchase", name: "Purchasing" },
    { id: "forecast", name: "Finance & balance sheet" },
  ],
  th: [
    { id: "sales", name: "ขาย & พยากรณ์" },
    { id: "inventory", name: "คลังสินค้า & โกดัง" },
    { id: "crm", name: "CRM & บริการลูกค้า" },
    { id: "marketing", name: "การตลาด & โฆษณา" },
    { id: "operations", name: "ประสิทธิภาพปฏิบัติการ" },
    { id: "hr", name: "บุคคล & HR" },
    { id: "purchase", name: "จัดซื้อ" },
    { id: "forecast", name: "การเงิน & งบดุล" },
  ],
};

export function getModuleCopy(locale: Locale): readonly ModuleCopy[] {
  return MODULE_COPY_BY_LOCALE[locale];
}
