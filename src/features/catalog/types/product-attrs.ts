/**
 * The product attribute list.
 *
 * Single source of truth for the CSV upload template, the import parser
 * and the export columns. The spec asks that the template follow the
 * attributes "if anything update" — driving all three from one array is
 * what makes that structural rather than a promise: add a field here and
 * the template, the importer and the export change together, because
 * there is nowhere else for them to disagree.
 *
 * Keys are the database column names on purpose. A separate display name
 * would need a mapping table, and a mapping table is a second place to
 * forget to update.
 */

export type AttrKind = "text" | "number" | "date" | "select" | "lookup";

export interface ProductAttr {
  key: string;
  labelEn: string;
  labelTh: string;
  kind: AttrKind;
  required?: boolean;
  options?: readonly string[];
  /** For `lookup`: the reference table whose `code` this column matches. */
  lookup?: "categories" | "divisions" | "units" | "suppliers";
  example: string;
}

export const PRODUCT_ATTRS: readonly ProductAttr[] = [
  { key: "sku", labelEn: "SKU", labelTh: "รหัสสินค้า", kind: "text", required: true, example: "COF-ARB-250" },
  { key: "barcode", labelEn: "Barcode", labelTh: "บาร์โค้ด", kind: "text", example: "8850001000012" },
  { key: "model_name", labelEn: "Model name", labelTh: "ชื่อรุ่น", kind: "text", required: true, example: "Arabica Doi Chang" },
  { key: "product_name", labelEn: "Product name", labelTh: "ชื่อสินค้า", kind: "text", required: true, example: "Arabica Whole Bean 250g" },
  { key: "description", labelEn: "Description", labelTh: "รายละเอียด", kind: "text", example: "Single-origin washed arabica, 250g" },
  // Uploaded as codes, not ids: a human filling in a spreadsheet has the
  // code in front of them and has never seen a uuid.
  { key: "category_code", labelEn: "Category code", labelTh: "รหัสหมวดหมู่", kind: "lookup", lookup: "categories", required: true, example: "COFFEE" },
  { key: "division_code", labelEn: "Division code", labelTh: "รหัสแผนก", kind: "lookup", lookup: "divisions", example: "BEV" },
  { key: "unit_code", labelEn: "Unit code", labelTh: "รหัสหน่วยนับ", kind: "lookup", lookup: "units", required: true, example: "BAG" },
  { key: "supplier_code", labelEn: "Supplier code", labelTh: "รหัสซัพพลายเออร์", kind: "lookup", lookup: "suppliers", example: "SUP-001" },
  { key: "inventory_model", labelEn: "Inventory model", labelTh: "วิธีคิดสต็อก", kind: "select", options: ["FIFO", "FEFO", "LIFO", "AVERAGE"], example: "FEFO" },
  { key: "rrp_price_incvat", labelEn: "RRP (inc-VAT)", labelTh: "ราคาแนะนำ (รวม VAT)", kind: "number", required: true, example: "420.00" },
  { key: "standard_cost_exvat", labelEn: "Standard cost (ex-VAT)", labelTh: "ต้นทุนมาตรฐาน (ไม่รวม VAT)", kind: "number", example: "210.00" },
  { key: "reorder_point", labelEn: "Reorder point", labelTh: "จุดสั่งซื้อซ้ำ", kind: "number", example: "120" },
  { key: "mfd", labelEn: "MFD", labelTh: "วันที่ผลิต", kind: "date", example: "2026-01-08" },
  { key: "exp", labelEn: "EXP", labelTh: "วันหมดอายุ", kind: "date", example: "2027-01-08" },
  { key: "is_premium", labelEn: "Premium / giveaway", labelTh: "ของแถม / พรีเมียม", kind: "select", options: ["no", "yes"], example: "no" },
  { key: "status", labelEn: "Status", labelTh: "สถานะ", kind: "select", options: ["active", "archived"], example: "active" },
];

export const PRODUCT_ATTR_KEYS: readonly string[] = PRODUCT_ATTRS.map((a) => a.key);

export function requiredProductAttrs(): readonly ProductAttr[] {
  return PRODUCT_ATTRS.filter((a) => a.required);
}
