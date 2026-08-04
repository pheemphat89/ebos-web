/**
 * Domain layer: pure VAT math, zero framework/DB dependencies — same rule
 * as domain/plans and domain/costing.
 *
 * Sales prices are entered and stored INC-VAT (see sales_order_lines in
 * schema-sales-record-v2.sql): that is what a POS or marketplace reports,
 * and what the customer actually paid. Ex-VAT is derived here at read
 * time and never stored, because an inc-VAT figure rounded to 2dp has no
 * exact ex-VAT counterpart at 2dp — storing the derived value would mean
 * it no longer multiplies back to the real Grand Total.
 *
 * Dashboards still LEAD with ex-VAT: product cost is ex-VAT, so only the
 * ex-VAT revenue figure is directly comparable for margin/GP.
 *
 * Discounts reduce the taxable base (they are price reductions at point
 * of sale, not post-tax rebates), and shipping charged by a VAT-registered
 * seller is part of that base — so VAT is computed on the net figure
 * after discounts and after shipping.
 */

export const THAI_VAT_RATE = 0.07;

export interface OrderTotals {
  /** Sum of line quantity x unit price, before any discount. */
  readonly grossIncVat: number;
  /** Line-level product discounts. */
  readonly productDiscountIncVat: number;
  /** Order-level discounts: coupon + platform + member + point. */
  readonly orderDiscountIncVat: number;
  readonly shippingIncVat: number;
  /** What the customer pays: gross - discounts + shipping. */
  readonly netIncVat: number;
  /** Revenue on the same basis as cost — the figure dashboards lead with. */
  readonly subtotalExVat: number;
  readonly vatAmount: number;
}

export interface OrderChargeInput {
  readonly lineAmountsIncVat: readonly number[];
  readonly productDiscountIncVat?: number;
  readonly couponDiscountIncVat?: number;
  readonly platformDiscountIncVat?: number;
  readonly memberDiscountIncVat?: number;
  readonly pointDiscountIncVat?: number;
  readonly shippingChargeIncVat?: number;
}

export function incVatToExVat(incVatAmount: number): number {
  return incVatAmount / (1 + THAI_VAT_RATE);
}

export function vatWithinIncVat(incVatAmount: number): number {
  return incVatAmount - incVatToExVat(incVatAmount);
}

export function exVatToIncVat(exVatAmount: number): number {
  return exVatAmount * (1 + THAI_VAT_RATE);
}

export function calcOrderTotals(input: OrderChargeInput): OrderTotals {
  const grossIncVat = input.lineAmountsIncVat.reduce((sum, a) => sum + a, 0);
  const productDiscountIncVat = input.productDiscountIncVat ?? 0;
  const orderDiscountIncVat =
    (input.couponDiscountIncVat ?? 0) +
    (input.platformDiscountIncVat ?? 0) +
    (input.memberDiscountIncVat ?? 0) +
    (input.pointDiscountIncVat ?? 0);
  const shippingIncVat = input.shippingChargeIncVat ?? 0;

  const netIncVat = grossIncVat - productDiscountIncVat - orderDiscountIncVat + shippingIncVat;
  const subtotalExVat = incVatToExVat(netIncVat);

  return {
    grossIncVat,
    productDiscountIncVat,
    orderDiscountIncVat,
    shippingIncVat,
    netIncVat,
    subtotalExVat,
    vatAmount: netIncVat - subtotalExVat,
  };
}

/**
 * Compares the total HIVE computes against the one the source stated.
 *
 * Sources round per line while HIVE rounds once at the end, so exact
 * equality is the wrong test — anything within a satang per line is
 * rounding, not a data problem. A larger gap means the feed is missing a
 * charge or a discount column and the import should say so rather than
 * quietly booking a total nobody can reconcile.
 */
export function reconcileGrandTotal(
  computedIncVat: number,
  statedIncVat: number | null | undefined,
  lineCount: number
): { ok: true } | { ok: false; difference: number } {
  if (statedIncVat === null || statedIncVat === undefined) return { ok: true };
  const tolerance = Math.max(0.01 * Math.max(lineCount, 1), 0.01);
  const difference = Number((computedIncVat - statedIncVat).toFixed(2));
  return Math.abs(difference) <= tolerance ? { ok: true } : { ok: false, difference };
}
