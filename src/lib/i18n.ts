/**
 * Minimal bilingual layer for application chrome.
 *
 * CLIENT-SAFE. This file must never import next/headers or any other
 * server-only API: Sidebar, TopNavbar and BottomNav are Client Components
 * and pull `tr` from here, so a server import would break the whole app at
 * runtime. Reading the cookie lives in i18n-server.ts instead.
 *
 * Scoped deliberately to navigation and shell copy — the strings a user
 * sees on every screen. Page-level content is translated in its own
 * feature, so this file does not grow into a global string dump that
 * every feature has to reach into.
 *
 * Thai is the default: the product targets Thai SMEs, so English is the
 * alternative rather than the baseline.
 */

export type Lang = "th" | "en";

export const LOCALE_COOKIE = "ebos_lang";
export const DEFAULT_LANG: Lang = "th";

type Entry = Record<Lang, string>;

export const CHROME: Record<string, Entry> = {
  // Nav groups
  overview: { en: "Overview", th: "ภาพรวม" },
  execution: { en: "Execution", th: "บันทึกข้อมูล" },
  reports: { en: "Reports", th: "รายงาน" },
  planning: { en: "Planning", th: "การวางแผน" },
  operations: { en: "Operations", th: "การดำเนินงาน" },
  configuration: { en: "Configuration", th: "การกำหนดค่า" },

  // Nav items
  dashboard: { en: "Dashboard", th: "แดชบอร์ด" },
  analysis: { en: "Analysis", th: "วิเคราะห์" },
  aiAgents: { en: "AI Copilot", th: "ผู้ช่วย AI" },
  salesEntry: { en: "Sales Entry", th: "บันทึกการขาย" },
  poEntry: { en: "Purchase Order", th: "ใบสั่งซื้อ" },
  arApEntry: { en: "AR / AP", th: "ลูกหนี้ / เจ้าหนี้" },
  pnlReport: { en: "P&L Report", th: "งบกำไรขาดทุน" },
  psiReport: { en: "PSI Report", th: "รายงาน PSI" },
  budgetForecast: { en: "Budget & Forecast", th: "งบประมาณและพยากรณ์" },
  sales: { en: "Sales", th: "ยอดขาย" },
  finance: { en: "Finance", th: "การเงิน" },
  inventory: { en: "Inventory", th: "สินค้าคงคลัง" },
  products: { en: "Products", th: "สินค้า" },
  suppliers: { en: "Suppliers", th: "ซัพพลายเออร์" },
  costing: { en: "Cost Engine", th: "ต้นทุน" },
  pricing: { en: "Pricing Engine", th: "ตั้งราคา" },
  dataSetup: { en: "Data Setup", th: "ตั้งค่าข้อมูล" },
  settings: { en: "Settings", th: "ตั้งค่า" },

  // Bottom nav
  home: { en: "Home", th: "หน้าแรก" },
  execute: { en: "Execute", th: "บันทึก" },
  plan: { en: "Plan", th: "วางแผน" },
  more: { en: "More", th: "เพิ่มเติม" },

  // Topbar
  searchPlaceholder: { en: "Search…", th: "ค้นหา…" },
  notifications: { en: "Notifications", th: "การแจ้งเตือน" },
  toggleSidebar: { en: "Toggle sidebar", th: "ย่อ/ขยายเมนู" },
  openMenu: { en: "Open menu", th: "เปิดเมนู" },
  owner: { en: "Owner", th: "เจ้าของกิจการ" },
};

export function tr(key: string, lang: Lang): string {
  return CHROME[key]?.[lang] ?? key;
}
