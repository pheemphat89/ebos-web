import "server-only";
import { createClient } from "./supabase-server";
import type { Database } from "../types/database.types";

type TableName = keyof Database["public"]["Tables"];

/**
 * Why every read goes through here.
 *
 * Two failure modes look identical to a page that just calls `.select()`
 * and renders the result: the migrations have not been run, and the user
 * is not signed in. Both produce an empty array, and an empty array
 * renders as a dashboard full of zeroes — which reads as "the business
 * did nothing" rather than "this screen cannot see anything".
 *
 * `DataState` keeps the difference, so a page can say which one happened.
 */

export type DataReadiness = "ok" | "no-schema" | "no-session" | "error";

export interface DataState<T> {
  rows: T[];
  readiness: DataReadiness;
  message: string | null;
}

/** PostgREST's code for "that table is not in the schema cache". */
const MISSING_TABLE = "PGRST205";

/**
 * PostgREST caps a response at 1,000 rows regardless of what you ask for.
 * The seeded database has more sales order lines than that, so a single
 * select would silently return a truncated dataset and every total
 * computed from it would be quietly, plausibly wrong. Paging until a short
 * page arrives is the only way to know you have all of it.
 */
const PAGE = 1000;

/**
 * Reads a whole table.
 *
 * No filter argument on purpose. The largest table in the seeded database
 * is a few thousand rows of a dozen small columns, and pushing predicates
 * down would buy nothing measurable while splitting the filtering logic
 * between SQL and TypeScript — where the two would eventually disagree.
 * Callers filter the returned array. Revisit this when a table outgrows
 * the tens of thousands, not before.
 */
export async function fetchAll<T>(table: TableName, columns = "*"): Promise<DataState<T>> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      rows: [],
      readiness: "no-session",
      message: "Not signed in — Row-Level Security returns nothing to an anonymous caller.",
    };
  }

  const out: T[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .range(from, from + PAGE - 1);

    if (error) {
      return {
        rows: [],
        readiness: error.code === MISSING_TABLE ? "no-schema" : "error",
        message:
          error.code === MISSING_TABLE
            ? `Table "${table}" does not exist yet. Run the schema files in the Supabase SQL Editor.`
            : error.message,
      };
    }

    const page = (data ?? []) as unknown as T[];
    out.push(...page);
    if (page.length < PAGE) break;
  }

  return { rows: out, readiness: "ok", message: null };
}

/** Sums a numeric field, treating null as zero rather than NaN. */
export function sumBy<T>(rows: readonly T[], pick: (row: T) => number | null | undefined): number {
  return rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
}

/** Groups rows by a derived key, preserving first-seen order. */
export function groupBy<T, K extends string | number>(
  rows: readonly T[],
  key: (row: T) => K
): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    const bucket = map.get(k);
    if (bucket) bucket.push(row);
    else map.set(k, [row]);
  }
  return map;
}

/**
 * The worst readiness across several reads.
 *
 * A page that loads five tables should report "the schema is missing" if
 * any one of them is missing, not average the problem away.
 */
export function worst(...states: { readiness: DataReadiness; message: string | null }[]): {
  readiness: DataReadiness;
  message: string | null;
} {
  const order: DataReadiness[] = ["no-session", "no-schema", "error", "ok"];
  return (
    states
      .slice()
      .sort((a, b) => order.indexOf(a.readiness) - order.indexOf(b.readiness))[0] ?? {
      readiness: "ok",
      message: null,
    }
  );
}
