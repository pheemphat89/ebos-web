/**
 * Week arithmetic for the PSI report.
 *
 * Pure, no I/O, importable from both Server and Client Components — the
 * grid on the client and the service on the server must agree to the day
 * about where a week starts, and the only way to guarantee that is for
 * both to call the same function.
 *
 * EVERYTHING HERE IS UTC. Dates are handled as `YYYY-MM-DD` strings and
 * built with `Date.UTC`, never with `new Date("2026-08-03")` interpreted
 * locally or with `toISOString()` on a local-time Date. In Bangkok
 * (UTC+7) a Date created at local midnight is 17:00 the previous day in
 * UTC, so `toISOString().slice(0, 10)` silently returns yesterday. On a
 * weekly grid that is not a cosmetic error: every Monday becomes the
 * preceding Sunday, and each week ends up filed under the week before it.
 */

/** A week, identified by its Monday. */
export interface PsiWeek {
  /** Monday, ISO `YYYY-MM-DD`. The primary key of a column. */
  start: string;
  /** Sunday, ISO `YYYY-MM-DD`, inclusive. */
  end: string;
  /** ISO-8601 week number, 1–53. */
  weekNo: number;
  /** ISO week-numbering year, which is not always the calendar year. */
  isoYear: number;
  /**
   * True when the week has finished. Actual figures are only trustworthy
   * for these; everything from the current week onward is a projection.
   */
  isPast: boolean;
  /** The week containing today. */
  isCurrent: boolean;
}

const DAY_MS = 86_400_000;

/** Parses `YYYY-MM-DD` into a UTC timestamp. */
function ms(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
}

/** Formats a UTC timestamp back to `YYYY-MM-DD`. */
function iso(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** Today in UTC, as `YYYY-MM-DD`. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  return iso(ms(isoDate) + days * DAY_MS);
}

/**
 * The Monday of the week containing `isoDate`.
 *
 * getUTCDay() is 0 for Sunday, so Sunday has to walk back six days rather
 * than forward one — the off-by-one that puts the last day of a week into
 * the week after it.
 */
export function mondayOf(isoDate: string): string {
  const day = new Date(ms(isoDate)).getUTCDay();
  return addDays(isoDate, day === 0 ? -6 : 1 - day);
}

export function addWeeks(monday: string, weeks: number): string {
  return addDays(monday, weeks * 7);
}

/** Whole weeks between two Mondays; negative when `to` is earlier. */
export function weeksBetween(fromMonday: string, toMonday: string): number {
  return Math.round((ms(toMonday) - ms(fromMonday)) / (7 * DAY_MS));
}

/**
 * ISO-8601 week number and its week-numbering year.
 *
 * The year is reported separately because it genuinely differs from the
 * calendar year at the boundary: 1 January 2027 falls in ISO week 53 of
 * 2026. Labelling that column "W53 2027" would put it after W1 2027 in
 * any sort, which is how a year-end column ends up at the wrong end of
 * the grid.
 */
export function isoWeekOf(monday: string): { weekNo: number; isoYear: number } {
  // The Thursday of the same week determines the ISO year, by definition.
  const thursday = ms(addDays(monday, 3));
  const isoYear = new Date(thursday).getUTCFullYear();
  const jan4 = Date.UTC(isoYear, 0, 4);
  const firstMonday = ms(mondayOf(iso(jan4)));
  return { weekNo: Math.round((ms(monday) - firstMonday) / (7 * DAY_MS)) + 1, isoYear };
}

export function makeWeek(monday: string, today: string): PsiWeek {
  const end = addDays(monday, 6);
  const { weekNo, isoYear } = isoWeekOf(monday);
  return {
    start: monday,
    end,
    weekNo,
    isoYear,
    isPast: end < today,
    isCurrent: monday <= today && today <= end,
  };
}

/** How many weeks the grid shows on each side of the anchor by default. */
export const WEEKS_BACK = 16;
export const WEEKS_FORWARD = 16;

/**
 * The visible window: `back` weeks before the anchor, the anchor itself,
 * and `forward` after it. With the defaults that is 33 columns.
 *
 * `back` is a parameter rather than a constant because the spec asks to be
 * able to go further into the past than 16 weeks — the grid raises it and
 * re-renders, and nothing else has to know.
 */
export function buildWindow(
  anchorMonday: string,
  today: string,
  back: number = WEEKS_BACK,
  forward: number = WEEKS_FORWARD
): PsiWeek[] {
  const weeks: PsiWeek[] = [];
  for (let offset = -back; offset <= forward; offset++) {
    weeks.push(makeWeek(addWeeks(anchorMonday, offset), today));
  }
  return weeks;
}

/**
 * Where the window is centred for a given year.
 *
 * Picking the current year should land on this week — that is what a
 * planner means by "this year". Picking any other year has no current
 * week to centre on, so it centres on the first ISO week of that year
 * instead, which keeps the same 33-column shape either way.
 */
export function anchorForYear(year: number, today: string): string {
  const currentYear = Number(today.slice(0, 4));
  if (year === currentYear) return mondayOf(today);
  return mondayOf(`${year}-01-04`); // 4 Jan is always in ISO week 1.
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function parts(isoDate: string) {
  const date = new Date(ms(isoDate));
  return { d: date.getUTCDate(), m: date.getUTCMonth(), y: date.getUTCFullYear() };
}

/**
 * "3 – 9 Aug 2026", the label the spec asks for.
 *
 * Month and year are printed once when both ends share them and twice
 * when they do not, so "31 Aug – 6 Sep 2026" and "29 Dec 2025 – 4 Jan
 * 2026" both read correctly. Repeating the month on every label would be
 * simpler and would make a week that straddles two months unreadable at a
 * glance, which is the one case where the label actually matters.
 *
 * Thai years are Buddhist Era, which is the calendar Thai users read
 * dates in — a Thai UI showing 2026 is showing a year 543 years away.
 */
export function weekLabel(week: PsiWeek, lang: "en" | "th"): string {
  const th = lang === "th";
  const months = th ? MONTHS_TH : MONTHS_EN;
  const from = parts(week.start);
  const to = parts(week.end);
  const year = (y: number) => (th ? y + 543 : y);

  if (from.y !== to.y) {
    return `${from.d} ${months[from.m]} ${year(from.y)} - ${to.d} ${months[to.m]} ${year(to.y)}`;
  }
  if (from.m !== to.m) {
    return `${from.d} ${months[from.m]} - ${to.d} ${months[to.m]} ${year(to.y)}`;
  }
  return `${from.d} - ${to.d} ${months[to.m]} ${year(to.y)}`;
}

/** Short form, e.g. "3 Aug". */
export function weekShortLabel(week: PsiWeek, lang: "en" | "th"): string {
  const from = parts(week.start);
  return `${from.d} ${(lang === "th" ? MONTHS_TH : MONTHS_EN)[from.m]}`;
}

/**
 * The column head: "3-9 Aug", or "31 Aug-6 Sep" when the week straddles
 * two months.
 *
 * The year is dropped because a column is 58 pixels wide and the year is
 * on the picker directly above the grid. The full label with the year
 * stays available as the tooltip, so nothing is actually lost.
 */
export function weekRangeLabel(week: PsiWeek, lang: "en" | "th"): string {
  const months = lang === "th" ? MONTHS_TH : MONTHS_EN;
  const from = parts(week.start);
  const to = parts(week.end);
  return from.m === to.m
    ? `${from.d}-${to.d} ${months[to.m]}`
    : `${from.d} ${months[from.m]}-${to.d} ${months[to.m]}`;
}
