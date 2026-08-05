/**
 * Stock arithmetic, in one place.
 *
 * The PSI report and the Inventory overview both need "how much is there"
 * and "how fast is it going", and they had two implementations of each.
 * They disagreed — 10 units against 6, 0.25 a week against 0.50 — and both
 * were defensible in isolation, which is exactly what makes that class of
 * bug expensive: nobody can say which screen is wrong.
 *
 * Pure. No I/O, no `server-only`: the PSI grid re-runs the projection in
 * the browser and has to reach the same numbers the server did.
 */

/** The columns of inventory_movements these functions actually read. */
export interface MovementLike {
  product_id: string;
  /** timestamptz from Postgres. Compared as a string against ISO dates. */
  moved_at: string;
  movement_type: string;
  quantity_delta: number;
}

/**
 * Stock on hand as at a date, INCLUSIVE of that date.
 *
 * The `asOf` bound is the whole point. A receipt keyed with next
 * fortnight's date is already in the ledger, and a sum with no upper bound
 * counts it as stock in the building — which is how a warehouse report
 * ends up promising goods that are still at the supplier.
 *
 * `moved_at` is a timestamp and `asOf` is a date, so the comparison is
 * against the END of that day: "2026-08-05T14:00:00Z" must count as the
 * 5th, and it does because it sorts before "2026-08-05z".
 */
export function onHandAsOf(movements: readonly MovementLike[], asOf: string): Map<string, number> {
  const out = new Map<string, number>();
  const bound = `${asOf}z`;
  for (const move of movements) {
    if (move.moved_at >= bound) continue;
    out.set(move.product_id, (out.get(move.product_id) ?? 0) + move.quantity_delta);
  }
  return out;
}

/**
 * Movements dated AFTER a date — goods booked in but not yet arrived.
 *
 * Kept separate rather than quietly dropped. Somebody keyed those units in
 * for a reason, and a screen that simply stops showing them invites the
 * question "where did my four bags go".
 */
export function incomingAfter(movements: readonly MovementLike[], asOf: string): Map<string, number> {
  const out = new Map<string, number>();
  const bound = `${asOf}z`;
  for (const move of movements) {
    if (move.moved_at < bound) continue;
    out.set(move.product_id, (out.get(move.product_id) ?? 0) + move.quantity_delta);
  }
  return out;
}

/**
 * Average units sold per week, over completed weeks only.
 *
 * TWO PROPERTIES THAT LOOK LIKE DETAIL AND ARE NOT:
 *
 *   The window ends at the current Monday, so the part-week we are
 *   standing in never drags the average down. On a Wednesday, including
 *   this week divides three days of sales by a whole week.
 *
 *   It is a fixed CALENDAR window, not "the last N columns of whatever is
 *   on screen" — otherwise scrolling the PSI grid back in time would
 *   quietly change every forecast in it.
 *
 * Divided by the full `weeks` count, not by the number of weeks that
 * happened to have a sale: a product that sold in two weeks out of eight
 * is a slow mover, and dividing by two would report it as a fast one.
 */
export function trailingWeeklySale(
  movements: readonly MovementLike[],
  currentMonday: string,
  weeks: number,
  mondayOf: (isoDate: string) => string
): Map<string, number> {
  const from = shiftWeeks(currentMonday, -weeks);
  const byProduct = new Map<string, Map<string, number>>();

  for (const move of movements) {
    if (move.movement_type !== "sale") continue;
    if (move.moved_at < from || move.moved_at >= currentMonday) continue;

    const week = mondayOf(move.moved_at);
    const bucket = byProduct.get(move.product_id) ?? new Map<string, number>();
    // Sale deltas are negative; the average is a positive rate.
    bucket.set(week, (bucket.get(week) ?? 0) - move.quantity_delta);
    byProduct.set(move.product_id, bucket);
  }

  const out = new Map<string, number>();
  for (const [productId, perWeek] of byProduct) {
    const total = [...perWeek.values()].reduce((sum, n) => sum + n, 0);
    out.set(productId, Math.round((total / weeks) * 100) / 100);
  }
  return out;
}

function shiftWeeks(isoDate: string, weeks: number): string {
  const base = Date.UTC(
    Number(isoDate.slice(0, 4)),
    Number(isoDate.slice(5, 7)) - 1,
    Number(isoDate.slice(8, 10))
  );
  return new Date(base + weeks * 7 * 86_400_000).toISOString().slice(0, 10);
}
