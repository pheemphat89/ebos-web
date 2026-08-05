/**
 * The roll-forward: I = previous closing + P - S.
 *
 * One definition, used by the service that renders the grid and by the
 * grid that recomputes it live while somebody types. Those two ran the
 * same arithmetic in two places before this module existed, which is a
 * bug waiting for its first divergence: the planner would act on the
 * number in front of them and the server would save a different one, with
 * nothing on screen to say so.
 *
 * Pure and free of I/O, so both a Server Component and a browser can call
 * it — and so it can be tested without a database.
 */

export interface ProjectionWeek {
  /** True once the week has ended: its figures are transactions, not intent. */
  isActual: boolean;
  /** Ledger closing balance at the end of a finished week. Ignored otherwise. */
  actualClosing: number;
  /** What arrived and what sold in a finished week. Ignored otherwise. */
  actualPurchase: number;
  actualSale: number;
  /**
   * The part of P nobody types: goods already received this week plus
   * quantity still outstanding on purchase orders.
   */
  basePurchase: number;
  /** What S falls back to when no sale is planned — normally the trailing average. */
  baseSale: number;
  /**
   * The planned purchase on top of `basePurchase`. Must already be zero
   * for a plan that has become a purchase order: the PO is counted in
   * `basePurchase`, and adding the plan as well is the same intent
   * counted twice, which inflates every closing balance after it.
   */
  plannedPurchase: number;
  /** A planned sale REPLACES the fallback. Zero means nothing was planned. */
  plannedSale: number;
}

export interface ProjectedWeek {
  purchase: number;
  sale: number;
  closing: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Walks the window once, carrying the balance.
 *
 * A finished week takes its closing straight from the ledger rather than
 * from previous + P - S. The two differ whenever the week contains a
 * stock adjustment or a customer return, and when they differ the ledger
 * is right — that is the whole point of an adjustment. Forcing the
 * arithmetic to close would mean burying the adjustment inside P or S,
 * where nobody would ever find it again.
 *
 * `opening` is the balance immediately before the first week shown, so a
 * window that starts mid-history still projects from a real number.
 */
export function rollForward(opening: number, weeks: readonly ProjectionWeek[]): ProjectedWeek[] {
  let running = opening;

  return weeks.map((week) => {
    if (week.isActual) {
      running = week.actualClosing;
      return {
        purchase: round2(week.actualPurchase),
        sale: round2(week.actualSale),
        closing: round2(running),
      };
    }

    const purchase = week.basePurchase + week.plannedPurchase;
    const sale = week.plannedSale > 0 ? week.plannedSale : week.baseSale;
    running = running + purchase - sale;

    return { purchase: round2(purchase), sale: round2(sale), closing: round2(running) };
  });
}
