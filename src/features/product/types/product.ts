/**
 * Product attribute definition.
 *
 * This list is the single source of truth for the create form, the CSV
 * upload template and the export columns. The spec asks that the template
 * track the attributes "if anything update" — driving all three from one
 * array is what makes that structural rather than a promise: adding a
 * field here changes the form, the template and the export together, so
 * they cannot drift apart.
 */

export type AttrKind = "text" | "number" | "date" | "select";

export interface ProductAttr {
  key: string;
  labelEn: string;
  labelTh: string;
  kind: AttrKind;
  required?: boolean;
  /** For `select` — option values as stored. */
  options?: readonly string[];
  placeholder?: string;
  helpEn?: string;
  helpTh?: string;
}

export const PRODUCT_ATTRS: readonly ProductAttr[] = [
  { key: "sku", labelEn: "SKU", labelTh: "รหัสสินค้า", kind: "text", required: true, placeholder: "COF-001" },
  { key: "barcode", labelEn: "Barcode", labelTh: "บาร์โค้ด", kind: "text", placeholder: "8850000000001" },
  { key: "model_name", labelEn: "Model name", labelTh: "ชื่อรุ่น", kind: "text", required: true },
  { key: "product_name", labelEn: "Product name", labelTh: "ชื่อสินค้า", kind: "text", required: true },
  { key: "category", labelEn: "Category", labelTh: "หมวดหมู่", kind: "text", required: true },
  { key: "division", labelEn: "Division", labelTh: "แผนก", kind: "text" },
  { key: "unit", labelEn: "Unit", labelTh: "หน่วย", kind: "text", required: true, placeholder: "pcs" },
  {
    key: "inventory_model",
    labelEn: "Inventory model",
    labelTh: "วิธีคิดสต็อก",
    kind: "select",
    options: ["FIFO", "FEFO", "LIFO", "AVERAGE"],
  },
  {
    key: "rrp_price",
    labelEn: "RRP (inc-VAT)",
    labelTh: "ราคาแนะนำ (รวม VAT)",
    kind: "number",
    required: true,
    helpEn: "Recommended retail price. Auto-filled on sales lines from here.",
    helpTh: "ราคาขายแนะนำ ระบบจะดึงค่านี้ไปใส่ในรายการขายอัตโนมัติ",
  },
  { key: "standard_cost", labelEn: "Standard cost (ex-VAT)", labelTh: "ต้นทุนมาตรฐาน (ไม่รวม VAT)", kind: "number" },
  { key: "supplier_code", labelEn: "Supplier code", labelTh: "รหัสซัพพลายเออร์", kind: "text" },
  { key: "mfd", labelEn: "MFD", labelTh: "วันที่ผลิต", kind: "date" },
  { key: "exp", labelEn: "EXP", labelTh: "วันหมดอายุ", kind: "date" },
  {
    key: "is_premium",
    labelEn: "Premium / giveaway",
    labelTh: "ของแถม / พรีเมียม",
    kind: "select",
    options: ["no", "yes"],
    helpEn: "Excluded from units-sold on the dashboard.",
    helpTh: "ไม่นับรวมในจำนวนชิ้นที่ขายบนแดชบอร์ด",
  },
  { key: "status", labelEn: "Status", labelTh: "สถานะ", kind: "select", options: ["active", "archived"] },
];

export const PRODUCT_ATTR_KEYS: readonly string[] = PRODUCT_ATTRS.map((a) => a.key);

export function requiredAttrs(): readonly ProductAttr[] {
  return PRODUCT_ATTRS.filter((a) => a.required);
}
