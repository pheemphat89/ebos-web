/**
 * Where "actual" stops.
 *
 * Every screen that shows a figure labelled Actual has to agree on the
 * same cut-off, or the P&L, the AR/AP ageing and the Budget variance will
 * quietly disagree about the same month and nobody will be able to say
 * which one is wrong.
 *
 * THE RULE: a month is CLOSED once its last day has passed. The month we
 * are in is CURRENT — it has real transactions in it, but not all of them
 * yet, so its actual is a running total and not a result. Everything after
 * is FUTURE and has no actual at all.
 *
 * The distinction matters because a partial month read as a whole one is
 * the most convincing wrong number a management report can produce: on the
 * 5th of August, July's revenue and August's revenue sit side by side
 * looking comparable, and August is 16% of a month.
 *
 * ALL UTC. Bangkok is UTC+7, so `new Date().toISOString()` on a local
 * midnight returns yesterday, and a report generated at 6am on the 1st
 * would close the wrong month. Dates here are ISO strings (YYYY-MM-DD)
 * built with Date.UTC and compared as strings, which for ISO dates is the
 * same as comparing dates.
 */

export type MonthState = "closed" | "current" | "future";

/** Today, UTC, as YYYY-MM-DD. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Days in a month. Month is 1-12, so day 0 of the next month works. */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** First day of a month, ISO. */
export function monthStart(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

/** Last day of a month, ISO. */
export function monthEnd(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(daysInMonth(year, month)).padStart(2, "0")}`;
}

export function monthStateOf(year: number, month: number, today = todayIso()): MonthState {
  if (monthEnd(year, month) < today) return "closed";
  if (monthStart(year, month) <= today) return "current";
  return "future";
}

export function isClosed(year: number, month: number, today = todayIso()): boolean {
  return monthStateOf(year, month, today) === "closed";
}

/**
 * The last day of the last complete month — the date actuals are good to.
 *
 * On 2026-08-05 this is 2026-07-31. On 2026-08-01 it is 2026-07-31 as
 * well: July only closes once the 31st is behind us, and on the 1st of
 * August it is.
 */
export function closedThrough(today = todayIso()): string {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const previous = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  return monthEnd(previous.year, previous.month);
}

/** Twelve month states for a year, January first. */
export function monthStatesOf(year: number, today = todayIso()): MonthState[] {
  return Array.from({ length: 12 }, (_, i) => monthStateOf(year, i + 1, today));
}

/**
 * How far into the current month we are, 0-1.
 *
 * Used to say "August is 16% elapsed" beside a partial figure rather than
 * leaving the reader to work out why it looks so small.
 */
export function monthElapsed(year: number, month: number, today = todayIso()): number {
  const state = monthStateOf(year, month, today);
  if (state === "closed") return 1;
  if (state === "future") return 0;
  return Number(today.slice(8, 10)) / daysInMonth(year, month);
}

/** Days between two ISO dates, positive when `to` is later. */
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)) - 1, Number(from.slice(8, 10)));
  const b = Date.UTC(Number(to.slice(0, 4)), Number(to.slice(5, 7)) - 1, Number(to.slice(8, 10)));
  return Math.round((b - a) / 86_400_000);
}

/**
 * Ageing buckets, by how overdue a document is.
 *
 * `current` means not yet due — the invoice is outstanding but nobody has
 * broken a promise. The three overdue bands are the standard 30/60/90,
 * because that is what a collections call is organised around and what a
 * bank asks for.
 */
export const AGEING_BUCKETS = ["current", "d1_30", "d31_60", "d61_90", "d90_plus"] as const;
export type AgeingBucket = (typeof AGEING_BUCKETS)[number];

export function ageingBucketOf(dueDate: string, today = todayIso()): AgeingBucket {
  const overdue = daysBetween(dueDate, today);
  if (overdue <= 0) return "current";
  if (overdue <= 30) return "d1_30";
  if (overdue <= 60) return "d31_60";
  if (overdue <= 90) return "d61_90";
  return "d90_plus";
}

export const AGEING_LABEL: Record<AgeingBucket, { en: string; th: string }> = {
  current: { en: "Not yet due", th: "ยังไม่ถึงกำหนด" },
  d1_30: { en: "1–30 days", th: "เกิน 1–30 วัน" },
  d31_60: { en: "31–60 days", th: "เกิน 31–60 วัน" },
  d61_90: { en: "61–90 days", th: "เกิน 61–90 วัน" },
  d90_plus: { en: "Over 90 days", th: "เกิน 90 วัน" },
};
