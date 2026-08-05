/**
 * Thai VAT. Pure arithmetic — no I/O, safe in Server and Client Components.
 *
 * Sales are stored INC-VAT because that is what the customer paid and what
 * the marketplace reports. Costs are stored EX-VAT because that is what the
 * supplier invoiced. Reports lead with ex-VAT revenue so that revenue and
 * cost are on the same basis; comparing an inc-VAT sale against an ex-VAT
 * cost overstates gross margin by roughly seven points, every time.
 */

export const VAT_RATE = 0.07;

/** Revenue net of VAT, from an amount that includes it. */
export function exVat(incVat: number, rate: number = VAT_RATE): number {
  return incVat / (1 + rate);
}

/** The VAT contained within an inc-VAT amount. */
export function vatOf(incVat: number, rate: number = VAT_RATE): number {
  return incVat - exVat(incVat, rate);
}

export function incVat(exVatAmount: number, rate: number = VAT_RATE): number {
  return exVatAmount * (1 + rate);
}

/** Rounds to satang. Use at the edge of a calculation, not between steps. */
export function toSatang(amount: number): number {
  return Math.round(amount * 100) / 100;
}
