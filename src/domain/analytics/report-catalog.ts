/**
 * Domain layer: static catalog of every report in the Analytics (Report)
 * left-nav layer — pure data, zero I/O, same rule as domain/plans.
 *
 * Most of these have no real data model behind them yet (CRM has no
 * customer entity, Accounting has no general ledger — see architecture.md
 * for what's actually built). Rather than fabricate numbers for reports
 * with nothing to ground them in, every entry without an `href` renders
 * through the generic /analytics/[slug] "not built yet" page. Entries
 * with an `href` link straight to a real page (either a purpose-built
 * report or an existing feature page doing double duty as one).
 */

export type ReportDepartment = "sales" | "marketing" | "operation" | "crm" | "accounting";

export interface ReportDef {
  slug: string;
  labelEn: string;
  labelTh: string;
  department: ReportDepartment;
  /** If set, the nav links directly here instead of the generic placeholder. */
  href?: string;
}

export const REPORT_CATALOG: readonly ReportDef[] = [
  // --- Sales Department ---
  { slug: "sales-performance", labelEn: "Sales Performance", labelTh: "ผลการขาย", department: "sales", href: "/sales" },
  {
    slug: "channel-performance",
    labelEn: "Channel Performance",
    labelTh: "ผลตามช่องทางขาย",
    department: "sales",
    href: "/reports/channel-performance",
  },
  { slug: "product-performance", labelEn: "Product Performance", labelTh: "ผลตามสินค้า", department: "sales", href: "/reports/product-performance" },
  { slug: "promotion", labelEn: "Promotion", labelTh: "โปรโมชัน", department: "sales" },
  { slug: "quotation", labelEn: "Quotation", labelTh: "ใบเสนอราคา", department: "sales" },
  { slug: "pipeline", labelEn: "Pipeline", labelTh: "ไปป์ไลน์การขาย", department: "sales" },
  { slug: "lead", labelEn: "Lead", labelTh: "ลูกค้าเป้าหมาย", department: "sales" },

  // --- Marketing Department ---
  { slug: "promotion-performance", labelEn: "Promotion Performance", labelTh: "ผลโปรโมชัน", department: "marketing" },
  { slug: "campaign-performance", labelEn: "Campaign Performance", labelTh: "ผลแคมเปญ", department: "marketing", href: "/marketing" },
  { slug: "online-ad-performance", labelEn: "Online Ad Performance", labelTh: "ผลโฆษณาออนไลน์", department: "marketing" },
  { slug: "content-performance", labelEn: "Content Performance", labelTh: "ผลคอนเทนต์", department: "marketing" },
  { slug: "affiliate-performance", labelEn: "Affiliate Performance", labelTh: "ผลพันธมิตร", department: "marketing" },
  { slug: "funnel-report", labelEn: "Funnel Report", labelTh: "รายงานฟันเนล", department: "marketing" },
  { slug: "email-line-crm-campaign", labelEn: "Email / LINE / CRM Campaign Report", labelTh: "รายงานแคมเปญอีเมล/ไลน์/CRM", department: "marketing" },

  // --- Operation Department ---
  { slug: "warehouse-report", labelEn: "Warehouse Report", labelTh: "รายงานคลังสินค้า", department: "operation" },
  { slug: "fulfilment-report", labelEn: "Fulfilment Report", labelTh: "รายงานการจัดส่งคำสั่งซื้อ", department: "operation", href: "/reports/fulfilment-report" },
  { slug: "last-mile-report", labelEn: "Last-mile Report", labelTh: "รายงานการขนส่งปลายทาง", department: "operation" },
  { slug: "inventory-report", labelEn: "Inventory Report", labelTh: "รายงานสินค้าคงคลัง", department: "operation", href: "/inventory" },
  { slug: "stock-movement", labelEn: "Stock Movement", labelTh: "ความเคลื่อนไหวสต็อก", department: "operation", href: "/reports/stock-movement" },
  { slug: "return-report", labelEn: "Return Report", labelTh: "รายงานการคืนสินค้า", department: "operation" },
  { slug: "purchase-report", labelEn: "Purchase Report", labelTh: "รายงานการจัดซื้อ", department: "operation", href: "/purchasing" },
  { slug: "supplier-report", labelEn: "Supplier Report", labelTh: "รายงานซัพพลายเออร์", department: "operation", href: "/reports/supplier-report" },

  // --- CRM Department --- (no customer entity exists yet — all placeholders)
  { slug: "crm-overview", labelEn: "Overview Report", labelTh: "ภาพรวม", department: "crm" },
  { slug: "segmentation-report", labelEn: "Segmentation Report", labelTh: "การแบ่งกลุ่มลูกค้า", department: "crm" },
  { slug: "ltv-report", labelEn: "Lifetime Value Report", labelTh: "มูลค่าลูกค้าตลอดอายุ", department: "crm" },
  { slug: "behavior-report", labelEn: "Behavior Report", labelTh: "พฤติกรรมลูกค้า", department: "crm" },
  { slug: "customer-service-report", labelEn: "Customer Service Report", labelTh: "รายงานบริการลูกค้า", department: "crm" },
  { slug: "geographic-report", labelEn: "Geographic Report", labelTh: "รายงานตามภูมิภาค", department: "crm" },
  { slug: "rfm-report", labelEn: "RFM Report", labelTh: "รายงาน RFM", department: "crm", href: "/reports/rfm" },

  // --- Accounting Department --- (no general ledger exists yet — all placeholders)
  { slug: "income-statement", labelEn: "Income Statement (P&L)", labelTh: "งบกำไรขาดทุน", department: "accounting" },
  { slug: "balance-sheet", labelEn: "Balance Sheet", labelTh: "งบดุล", department: "accounting" },
  { slug: "cash-flow-statement", labelEn: "Cash Flow Statement", labelTh: "งบกระแสเงินสด", department: "accounting" },
  { slug: "budget-vs-actual", labelEn: "Budget vs Actual", labelTh: "งบประมาณเทียบจริง", department: "accounting" },
  { slug: "expense-report", labelEn: "Expense Report", labelTh: "รายงานค่าใช้จ่าย", department: "accounting" },
  { slug: "accounts-receivable", labelEn: "Accounts Receivable (AR)", labelTh: "ลูกหนี้การค้า", department: "accounting" },
  { slug: "accounts-payable", labelEn: "Accounts Payable (AP)", labelTh: "เจ้าหนี้การค้า", department: "accounting" },
  { slug: "cost-center-report", labelEn: "Cost Center Report", labelTh: "รายงานศูนย์ต้นทุน", department: "accounting" },
  { slug: "tax-report", labelEn: "Tax Report", labelTh: "รายงานภาษี", department: "accounting" },
] as const;

export function getReport(slug: string): ReportDef | undefined {
  return REPORT_CATALOG.find((r) => r.slug === slug);
}

/** Why a given department's placeholder reports have nothing to show yet. */
export const DEPARTMENT_PLACEHOLDER_REASON: Record<ReportDepartment, { en: string; th: string }> = {
  sales: {
    en: "This report needs a data model HIVE doesn't have yet (promotions, quotations, or CRM pipeline/lead tracking).",
    th: "รายงานนี้ต้องการข้อมูลที่ HIVE ยังไม่มี (โปรโมชัน ใบเสนอราคา หรือไปป์ไลน์/ลูกค้าเป้าหมายใน CRM)",
  },
  marketing: {
    en: "This report needs ad-channel or content data HIVE doesn't collect yet — campaign spend/ROAS is already tracked under Marketing & ads.",
    th: "รายงานนี้ต้องการข้อมูลช่องทางโฆษณาหรือคอนเทนต์ที่ HIVE ยังไม่ได้เก็บ — งบและ ROAS ของแคมเปญมีอยู่แล้วในหน้าการตลาด",
  },
  operation: {
    en: "This report needs a data model HIVE doesn't have yet (warehouse locations, shipping carriers, or returns).",
    th: "รายงานนี้ต้องการข้อมูลที่ HIVE ยังไม่มี (ตำแหน่งคลังสินค้า บริษัทขนส่ง หรือการคืนสินค้า)",
  },
  crm: {
    en: "CRM reporting needs a customer record system, which HIVE hasn't built yet — sales orders currently store only a free-text customer name.",
    th: "รายงาน CRM ต้องการระบบข้อมูลลูกค้าซึ่ง HIVE ยังไม่ได้สร้าง — ขณะนี้คำสั่งซื้อเก็บแค่ชื่อลูกค้าเป็นข้อความเท่านั้น",
  },
  accounting: {
    en: "Accounting reports need a general ledger (chart of accounts, journal entries), which HIVE hasn't built yet.",
    th: "รายงานบัญชีต้องการสมุดบัญชีแยกประเภท (ผังบัญชี รายการบันทึกบัญชี) ซึ่ง HIVE ยังไม่ได้สร้าง",
  },
};

export function getReportsByDepartment(department: ReportDepartment): ReportDef[] {
  return REPORT_CATALOG.filter((r) => r.department === department);
}
