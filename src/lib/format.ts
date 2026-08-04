/**
 * Presentation formatting. Pure functions, no I/O — safe to import from
 * both Server and Client Components.
 *
 * Thai Baht is the reporting currency, so it is the default here rather
 * than a parameter every call site has to remember to pass.
 */

const THB = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const NUMBER = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const PERCENT = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatTHB(amount: number): string {
  return THB.format(amount);
}

export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** Takes a ratio (0.185), not a pre-multiplied percentage. */
export function formatPercent(ratio: number): string {
  return PERCENT.format(ratio);
}

/** ISO date (YYYY-MM-DD) for `<input type="date">` and Postgres `date`. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
