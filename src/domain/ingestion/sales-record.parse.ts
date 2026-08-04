/**
 * Domain layer: turns flat sales rows into grouped orders. Pure, zero I/O.
 *
 * This is the single normaliser behind every sales input method — manual
 * entry, barcode scan, CSV upload, Google Sheets sync and the inbound API
 * all call it, so a row that imports one way imports identically the
 * other ways. Adding a POS connector later means mapping that vendor's
 * payload to FlatSalesRow; nothing downstream changes.
 *
 * Flat (one row per line item) because that is the shape every POS export,
 * spreadsheet and marketplace extract already produces. Rows sharing a
 * `sales_order` value collapse into one order with several lines.
 *
 * ORDER-LEVEL FIELDS (shipping, coupon/platform/member/point discounts,
 * grand total, promotion, customer, channel, branch) appear ONLY on an
 * order's first row and are blank on the rest — so they are carried
 * forward per order and a blank is read as "same as the header", never
 * as zero-overwriting-a-real-value.
 *
 * Money is INC-VAT throughout: it is what the customer paid and what the
 * source reports. Ex-VAT is derived in domain/sales/vat.calc.ts.
 */

export interface FlatSalesRow {
  // Timing
  date?: string;
  time?: string;
  day?: string;
  // Order identity + context
  sales_order?: string;
  channel?: string;
  branch?: string;
  promotion_id?: string;
  // Product identity
  sku?: string;
  barcode?: string;
  model_name?: string;
  product_name?: string;
  category?: string;
  division?: string;
  // Line money (inc-VAT)
  piece?: string | number;
  rrp_price?: string | number;
  selling_price?: string | number;
  product_discount?: string | number;
  // Order money (inc-VAT, first row of the order only)
  coupon_discount?: string | number;
  platform_discount?: string | number;
  member_discount?: string | number;
  point_discount?: string | number;
  shipping_charge?: string | number;
  grand_total?: string | number;
  point_redeem?: string | number;
  // Customer
  member_id?: string;
  customer_name?: string;
  customer_phone_number?: string;
  customer_shipping_address?: string;
  zip_code?: string;
  customer_billing_address?: string;
  customer_tax_id?: string;
  customer_branch_id?: string;
  // Lifecycle
  status?: string;
}

export type ImportedOrderStatus = "draft" | "confirmed" | "fulfilled";

export interface NormalizedSalesLine {
  sku: string;
  barcode: string | null;
  quantity: number;
  unitPriceIncVat: number;
  rrpPriceIncVat: number | null;
  productDiscountIncVat: number;
}

export interface NormalizedCustomer {
  memberId: string | null;
  name: string;
  phone: string | null;
  shippingAddress: string | null;
  zipCode: string | null;
  billingAddress: string | null;
  taxId: string | null;
  customerBranchId: string | null;
}

export interface NormalizedSalesOrder {
  orderNo: string;
  orderDate: string;
  orderTime: string | null;
  channel: string | null;
  branch: string | null;
  promotionId: string | null;
  status: ImportedOrderStatus;
  customer: NormalizedCustomer;
  couponDiscountIncVat: number;
  platformDiscountIncVat: number;
  memberDiscountIncVat: number;
  pointDiscountIncVat: number;
  shippingChargeIncVat: number;
  pointRedeem: number;
  /** What the source said the customer paid, kept for reconciliation. */
  statedGrandTotalIncVat: number | null;
  lines: NormalizedSalesLine[];
}

export interface RowError {
  row: number;
  message: string;
}

export interface NormalizeResult {
  orders: NormalizedSalesOrder[];
  errors: RowError[];
}

const STATUSES: readonly ImportedOrderStatus[] = ["draft", "confirmed", "fulfilled"];

const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function str(value: unknown): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

/**
 * Accepts the spec's DD-MMM-YYYY (01-Aug-2026) and plain ISO, because the
 * API and Google Sheets both tend to emit ISO while spreadsheets and POS
 * exports use the human format.
 */
export function parseFlexibleDate(raw: string): string | null {
  const value = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return Number.isNaN(Date.parse(value)) ? null : value;
  }

  const match = /^(\d{1,2})[-/\s]([A-Za-z]{3,})[-/\s](\d{4})$/.exec(value);
  if (!match) return null;

  const [, dayRaw, monthRaw, year] = match;
  const month = MONTHS[monthRaw!.slice(0, 3).toLowerCase()];
  if (!month) return null;

  const day = dayRaw!.padStart(2, "0");
  const iso = `${year}-${month}-${day}`;
  // Rejects 31-Feb and similar: Date normalises them to the next month,
  // so a round-trip mismatch means the date never existed.
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCDate() !== Number(day)) return null;
  return iso;
}

/** HH:MM or HH:MM:SS, normalised to HH:MM:SS for Postgres `time`. */
export function parseTime(raw: string): string | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim());
  if (!match) return null;
  const [, h, m, s] = match;
  const hours = Number(h);
  const minutes = Number(m);
  const seconds = Number(s ?? "0");
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return `${String(hours).padStart(2, "0")}:${m}:${String(seconds).padStart(2, "0")}`;
}

/** Parses money/quantity, tolerating the thousands separators spreadsheets emit. */
function parseNumber(raw: string): number | null {
  if (raw === "") return null;
  const cleaned = raw.replace(/,/g, "").replace(/[฿$]/g, "").trim();
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Optional non-negative money field; "" means absent, not zero. */
function parseMoney(
  raw: string,
  label: string,
  row: number,
  errors: RowError[]
): number | null {
  if (raw === "") return null;
  const value = parseNumber(raw);
  if (value === null) {
    errors.push({ row, message: `${label} "${raw}" is not a number.` });
    return null;
  }
  if (value < 0) {
    errors.push({ row, message: `${label} must not be negative.` });
    return null;
  }
  return value;
}

export function normalizeSalesRows(rows: FlatSalesRow[], rowOffset = 2): NormalizeResult {
  const errors: RowError[] = [];
  const byOrderNo = new Map<string, NormalizedSalesOrder>();
  let anonymousCount = 0;

  rows.forEach((raw, i) => {
    const row = i + rowOffset;
    const before = errors.length;

    // --- product identity: SKU preferred, barcode accepted as fallback ---
    const sku = str(raw.sku);
    const barcode = str(raw.barcode);
    if (!sku && !barcode) {
      errors.push({ row, message: "sku or barcode is required to identify the product." });
      return;
    }

    // --- timing ---
    const dateRaw = str(raw.date);
    if (!dateRaw) {
      errors.push({ row, message: "date is required." });
      return;
    }
    const orderDate = parseFlexibleDate(dateRaw);
    if (!orderDate) {
      errors.push({ row, message: `date "${dateRaw}" must be DD-MMM-YYYY (01-Aug-2026) or YYYY-MM-DD.` });
      return;
    }

    const timeRaw = str(raw.time);
    let orderTime: string | null = null;
    if (timeRaw) {
      orderTime = parseTime(timeRaw);
      if (!orderTime) {
        errors.push({ row, message: `time "${timeRaw}" must be HH:MM.` });
        return;
      }
    }

    // Day is derivable from date, so it is validated rather than stored —
    // a mismatch means the source's date and day disagree, which is worth
    // surfacing before the numbers built on that date are trusted.
    const dayRaw = str(raw.day);
    if (dayRaw) {
      const expected = DAY_NAMES[new Date(`${orderDate}T00:00:00Z`).getUTCDay()]!;
      if (dayRaw.slice(0, 3).toLowerCase() !== expected) {
        errors.push({ row, message: `day "${dayRaw}" does not match ${orderDate}.` });
        return;
      }
    }

    // --- line quantities and money (inc-VAT) ---
    const pieceRaw = str(raw.piece);
    if (pieceRaw === "") {
      errors.push({ row, message: "piece (quantity) is required." });
      return;
    }
    const quantity = parseNumber(pieceRaw);
    if (quantity === null || quantity <= 0) {
      errors.push({ row, message: "piece must be a number greater than 0." });
      return;
    }

    const sellingRaw = str(raw.selling_price);
    if (sellingRaw === "") {
      errors.push({ row, message: "selling_price is required." });
      return;
    }
    const unitPriceIncVat = parseMoney(sellingRaw, "selling_price", row, errors);
    const rrpPriceIncVat = parseMoney(str(raw.rrp_price), "rrp_price", row, errors);
    const productDiscountIncVat = parseMoney(str(raw.product_discount), "product_discount", row, errors);

    // --- order-level money: present on the order's first row only ---
    const couponDiscount = parseMoney(str(raw.coupon_discount), "coupon_discount", row, errors);
    const platformDiscount = parseMoney(str(raw.platform_discount), "platform_discount", row, errors);
    const memberDiscount = parseMoney(str(raw.member_discount), "member_discount", row, errors);
    const pointDiscount = parseMoney(str(raw.point_discount), "point_discount", row, errors);
    const shippingCharge = parseMoney(str(raw.shipping_charge), "shipping_charge", row, errors);
    const grandTotal = parseMoney(str(raw.grand_total), "grand_total", row, errors);

    const pointRedeemRaw = str(raw.point_redeem);
    let pointRedeem: number | null = null;
    if (pointRedeemRaw !== "") {
      const parsed = parseNumber(pointRedeemRaw);
      if (parsed === null || !Number.isInteger(parsed) || parsed < 0) {
        errors.push({ row, message: "point_redeem must be a whole number of points." });
      } else {
        pointRedeem = parsed;
      }
    }

    const statusRaw = str(raw.status).toLowerCase();
    if (statusRaw && !(STATUSES as readonly string[]).includes(statusRaw)) {
      errors.push({ row, message: `status "${statusRaw}" must be draft, confirmed or fulfilled.` });
    }

    // Any field-level problem above invalidates the whole row; bail before
    // it can contribute a half-parsed line to an order.
    if (errors.length > before) return;

    const line: NormalizedSalesLine = {
      sku: sku || barcode,
      barcode: barcode || null,
      quantity,
      unitPriceIncVat: unitPriceIncVat!,
      rrpPriceIncVat,
      productDiscountIncVat: productDiscountIncVat ?? 0,
    };

    const explicitOrderNo = str(raw.sales_order);
    const orderNo = explicitOrderNo || `ROW-${++anonymousCount}`;
    const existing = byOrderNo.get(orderNo);

    if (existing) {
      if (existing.orderDate !== orderDate) {
        errors.push({ row, message: `order ${orderNo} has conflicting date values.` });
        return;
      }
      // Order-level values legitimately repeat as blanks on later rows.
      // A non-blank that disagrees with the header is a real conflict; a
      // non-blank that agrees is harmless duplication.
      const conflict = checkOrderLevelConflict(existing, {
        couponDiscount,
        platformDiscount,
        memberDiscount,
        pointDiscount,
        shippingCharge,
        grandTotal,
      });
      if (conflict) {
        errors.push({ row, message: `order ${orderNo} has conflicting ${conflict} values.` });
        return;
      }
      existing.lines.push(line);
      return;
    }

    byOrderNo.set(orderNo, {
      orderNo,
      orderDate,
      orderTime,
      channel: str(raw.channel) || null,
      branch: str(raw.branch) || null,
      promotionId: str(raw.promotion_id) || null,
      status: (statusRaw as ImportedOrderStatus) || "confirmed",
      customer: {
        memberId: str(raw.member_id) || null,
        name: str(raw.customer_name) || "Walk-in customer",
        phone: str(raw.customer_phone_number) || null,
        shippingAddress: str(raw.customer_shipping_address) || null,
        zipCode: str(raw.zip_code) || null,
        billingAddress: str(raw.customer_billing_address) || null,
        taxId: str(raw.customer_tax_id) || null,
        customerBranchId: str(raw.customer_branch_id) || null,
      },
      couponDiscountIncVat: couponDiscount ?? 0,
      platformDiscountIncVat: platformDiscount ?? 0,
      memberDiscountIncVat: memberDiscount ?? 0,
      pointDiscountIncVat: pointDiscount ?? 0,
      shippingChargeIncVat: shippingCharge ?? 0,
      pointRedeem: pointRedeem ?? 0,
      statedGrandTotalIncVat: grandTotal,
      lines: [line],
    });
  });

  return { orders: [...byOrderNo.values()], errors };
}

function checkOrderLevelConflict(
  existing: NormalizedSalesOrder,
  incoming: {
    couponDiscount: number | null;
    platformDiscount: number | null;
    memberDiscount: number | null;
    pointDiscount: number | null;
    shippingCharge: number | null;
    grandTotal: number | null;
  }
): string | null {
  const checks: [string, number | null, number | null][] = [
    ["coupon_discount", incoming.couponDiscount, existing.couponDiscountIncVat],
    ["platform_discount", incoming.platformDiscount, existing.platformDiscountIncVat],
    ["member_discount", incoming.memberDiscount, existing.memberDiscountIncVat],
    ["point_discount", incoming.pointDiscount, existing.pointDiscountIncVat],
    ["shipping_charge", incoming.shippingCharge, existing.shippingChargeIncVat],
    ["grand_total", incoming.grandTotal, existing.statedGrandTotalIncVat],
  ];

  for (const [label, incomingValue, headerValue] of checks) {
    if (incomingValue !== null && incomingValue !== headerValue) return label;
  }
  return null;
}
