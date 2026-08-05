/**
 * The sales record attribute list.
 *
 * Single source of truth for the CSV template, the importer, the export
 * and the column help on screen. The spec asks that the template follow
 * the attributes "if anything update" — deriving all four from this one
 * array is what makes that structural: add a field here and every one of
 * them changes together, because there is nowhere else for them to
 * disagree.
 *
 * SCOPE IS THE IMPORTANT PART. A sales order is one header with many
 * lines, but a CSV is flat. `order` columns belong to the order and
 * appear ONLY on its first row; `line` columns repeat per row. Filling
 * the order columns on every row would invite two rows of the same order
 * to disagree about the shipping charge, and nothing could then say which
 * one was meant.
 */

export type SalesAttrScope = "order" | "line";
export type SalesAttrKind = "text" | "number" | "date" | "time" | "select" | "lookup";

export interface SalesAttr {
  key: string;
  labelEn: string;
  labelTh: string;
  scope: SalesAttrScope;
  kind: SalesAttrKind;
  required?: boolean;
  options?: readonly string[];
  /** Reference table this column's value is matched against by code. */
  lookup?: "branches" | "products" | "customers";
  example: string;
  helpEn?: string;
  helpTh?: string;
}

export const SALES_CHANNELS = [
  "Shopee",
  "Lazada",
  "TikTok Shop",
  "Website",
  "Retail Store",
  "LINE OA",
] as const;

export const SALES_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export const PAYMENT_METHODS = [
  "Cash",
  "QR PromptPay",
  "Credit Card",
  "Bank Transfer",
  "COD",
  "Marketplace Wallet",
] as const;

export const SALES_ATTRS: readonly SalesAttr[] = [
  // ---- Order identity -------------------------------------------------
  { key: "order_no", labelEn: "Order no.", labelTh: "เลขที่ออเดอร์", scope: "order", kind: "text", required: true, example: "SO-2026-01001" },
  { key: "order_date", labelEn: "Order date", labelTh: "วันที่ขาย", scope: "order", kind: "date", required: true, example: "2026-07-15" },
  { key: "order_time", labelEn: "Order time", labelTh: "เวลา", scope: "order", kind: "time", example: "14:30" },
  { key: "channel", labelEn: "Channel", labelTh: "ช่องทางขาย", scope: "order", kind: "select", required: true, options: SALES_CHANNELS, example: "Shopee" },
  { key: "external_order_id", labelEn: "Channel order ID", labelTh: "รหัสออเดอร์ช่องทาง", scope: "order", kind: "text", example: "SH-884521" },
  { key: "branch_code", labelEn: "Branch ID", labelTh: "รหัสสาขา", scope: "order", kind: "lookup", lookup: "branches", example: "BKK01" },

  // ---- Customer -------------------------------------------------------
  {
    key: "member_id",
    labelEn: "Member ID",
    labelTh: "รหัสสมาชิก",
    scope: "order",
    kind: "lookup",
    lookup: "customers",
    example: "MEM-0042",
    helpEn: "Matched against the customer database. A known member fills in the rest of this section.",
    helpTh: "ตรวจสอบกับฐานข้อมูลลูกค้า ถ้าเป็นสมาชิกที่มีอยู่แล้ว ระบบจะเติมข้อมูลส่วนที่เหลือให้",
  },
  { key: "customer_name", labelEn: "Customer name", labelTh: "ชื่อลูกค้า", scope: "order", kind: "text", required: true, example: "สมชาย ทองดี" },
  { key: "customer_phone", labelEn: "Customer phone", labelTh: "เบอร์โทรลูกค้า", scope: "order", kind: "text", example: "081-234-5678" },
  { key: "customer_tax_id", labelEn: "Customer Tax ID", labelTh: "เลขประจำตัวผู้เสียภาษี", scope: "order", kind: "text", example: "0105557000789" },

  // ---- Shipping address ----------------------------------------------
  // Two lines, kept apart: Thai courier labels and e-tax invoices need
  // them separately, and splitting one blob afterwards is guesswork.
  {
    key: "ship_line1",
    labelEn: "Address 1 — house no., village, unit/floor",
    labelTh: "ที่อยู่ 1 — บ้านเลขที่ หมู่บ้าน ชั้น/ห้อง",
    scope: "order",
    kind: "text",
    example: "123/45 หมู่บ้านสีวลี ชั้น 8",
  },
  {
    key: "ship_line2",
    labelEn: "Address 2 — soi, moo, street",
    labelTh: "ที่อยู่ 2 — ซอย หมู่ ถนน",
    scope: "order",
    kind: "text",
    example: "ซอย 12 หมู่ 3 ถนนสุขุมวิท",
  },
  { key: "ship_subdistrict", labelEn: "Subdistrict", labelTh: "ตำบล / แขวง", scope: "order", kind: "text", example: "คลองเตยเหนือ" },
  { key: "ship_district", labelEn: "District", labelTh: "อำเภอ / เขต", scope: "order", kind: "text", example: "วัฒนา" },
  { key: "ship_province", labelEn: "Province", labelTh: "จังหวัด", scope: "order", kind: "text", example: "กรุงเทพมหานคร" },
  {
    key: "ship_postcode",
    labelEn: "Postcode",
    labelTh: "รหัสไปรษณีย์",
    scope: "order",
    kind: "text",
    example: "10110",
    helpEn: "Derived from the subdistrict on screen; validated against it on import.",
    helpTh: "หน้าจอจะเติมให้จากตำบลที่เลือก และตรวจสอบความถูกต้องตอนนำเข้า",
  },

  // ---- Fulfilment and money at order level ---------------------------
  { key: "status", labelEn: "Status", labelTh: "สถานะ", scope: "order", kind: "select", options: SALES_STATUSES, example: "delivered" },
  { key: "payment_method", labelEn: "Payment method", labelTh: "วิธีชำระเงิน", scope: "order", kind: "select", options: PAYMENT_METHODS, example: "QR PromptPay" },
  { key: "promotion_id", labelEn: "Promotion ID", labelTh: "รหัสโปรโมชั่น", scope: "order", kind: "text", example: "PROMO-MIDYEAR" },
  { key: "tracking_no", labelEn: "Tracking no.", labelTh: "เลขพัสดุ", scope: "order", kind: "text", example: "TH0123456789" },
  { key: "shipping_charge_incvat", labelEn: "Shipping charge (inc-VAT)", labelTh: "ค่าจัดส่ง (รวม VAT)", scope: "order", kind: "number", example: "40.00" },
  { key: "coupon_discount_incvat", labelEn: "Coupon discount", labelTh: "ส่วนลดคูปอง", scope: "order", kind: "number", example: "50.00" },
  { key: "platform_discount_incvat", labelEn: "Platform discount", labelTh: "ส่วนลดแพลตฟอร์ม", scope: "order", kind: "number", example: "0.00" },
  { key: "member_discount_incvat", labelEn: "Member discount", labelTh: "ส่วนลดสมาชิก", scope: "order", kind: "number", example: "0.00" },
  { key: "point_discount_incvat", labelEn: "Point discount", labelTh: "ส่วนลดจากคะแนน", scope: "order", kind: "number", example: "0.00" },
  { key: "point_redeem", labelEn: "Points redeemed", labelTh: "คะแนนที่ใช้", scope: "order", kind: "number", example: "0" },

  // ---- Line ------------------------------------------------------------
  { key: "sku", labelEn: "SKU", labelTh: "รหัสสินค้า", scope: "line", kind: "lookup", lookup: "products", required: true, example: "COF-ARB-250" },
  { key: "quantity", labelEn: "Qty", labelTh: "จำนวน", scope: "line", kind: "number", required: true, example: "2" },
  {
    key: "rrp_price_incvat",
    labelEn: "Full price / RRP (inc-VAT)",
    labelTh: "ราคาเต็ม / RRP (รวม VAT)",
    scope: "line",
    kind: "number",
    example: "420.00",
    helpEn: "Read from the product master. Leave blank on import and the master value is used.",
    helpTh: "ดึงจากข้อมูลสินค้า หากเว้นว่างตอนนำเข้า ระบบจะใช้ค่าจากข้อมูลสินค้า",
  },
  {
    key: "unit_price_incvat",
    labelEn: "Selling price (inc-VAT)",
    labelTh: "ราคาขาย (รวม VAT)",
    scope: "line",
    kind: "number",
    required: true,
    example: "399.00",
    helpEn: "What was actually charged. The gap against RRP is the discount the reports measure.",
    helpTh: "ราคาที่เก็บจริง ส่วนต่างจาก RRP คือส่วนลดที่รายงานใช้วัด",
  },
  {
    key: "line_total_incvat",
    labelEn: "Line grand total",
    labelTh: "รวมของรายการ",
    scope: "line",
    kind: "number",
    example: "798.00",
    helpEn: "Qty x selling price. Recomputed on import — a supplied value that disagrees is reported, not trusted.",
    helpTh: "จำนวน x ราคาขาย ระบบคำนวณใหม่ตอนนำเข้า ถ้าค่าที่ส่งมาไม่ตรงจะแจ้งเตือน ไม่ใช้ค่าที่ส่งมา",
  },
];

export const SALES_ATTR_KEYS: readonly string[] = SALES_ATTRS.map((a) => a.key);

export function orderAttrs(): readonly SalesAttr[] {
  return SALES_ATTRS.filter((a) => a.scope === "order");
}

export function lineAttrs(): readonly SalesAttr[] {
  return SALES_ATTRS.filter((a) => a.scope === "line");
}

export function requiredSalesAttrs(): readonly SalesAttr[] {
  return SALES_ATTRS.filter((a) => a.required);
}
