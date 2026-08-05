"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { requireGroup } from "@/lib/session";
import { EDITABLE_SCENARIOS } from "../types/pnl-statement";
import type { PnlSaveState } from "./state";
import type { PlanLineRow, PlanScenario } from "@/database/types/database.types";

/**
 * A type guard rather than a Set lookup, so `scenario` narrows to the two
 * values plan_lines will accept. Without it every write below needs a cast
 * asserting exactly what this check has already proved.
 */
function isEditable(value: string): value is PlanScenario {
  return (EDITABLE_SCENARIOS as readonly string[]).includes(value);
}

/**
 * Saves the budget and the forecast.
 *
 * ONLY THOSE TWO. The Actual column is derived from sales orders and
 * posted expenses, and the one thing a P&L must never offer is a box that
 * lets someone type over what the business actually did. If an actual
 * looks wrong the document behind it is wrong, and that is where it gets
 * fixed — a correction keyed here would make the report disagree with the
 * ledger it is supposed to summarise, silently and permanently.
 *
 * Past months ARE writable, unlike the PSI plan. A past week's purchase is
 * a fact that already happened; a past month's budget is a decision that
 * was taken before the month began, and a company loading last year into
 * EBOS has to be able to key it. Refusing would make the system unable to
 * hold the history it exists to compare against.
 */
export async function savePnlPlanAction(
  _prev: PnlSaveState,
  form: FormData
): Promise<PnlSaveState> {
  await requireGroup("reports");

  const year = Number(String(form.get("year") ?? ""));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return { ok: false, error: `"${form.get("year")}" is not a year this report can hold.`, saved: 0, cleared: 0 };
  }

  const keys = form.getAll("cell_key").map((value) => String(value));
  const amounts = form.getAll("cell_amount").map((value) => String(value));

  if (keys.length === 0) {
    return { ok: false, error: "Nothing has changed, so there is nothing to save.", saved: 0, cleared: 0 };
  }

  const upserts: Partial<PlanLineRow>[] = [];
  /** Cells keyed to zero: [scenario, month, costCentreId] to delete. */
  const removals: { scenario: PlanScenario; month: number; costCenterId: string }[] = [];

  for (let i = 0; i < keys.length; i++) {
    const [scenario, rawMonth, costCenterId] = keys[i].split("|");

    if (!isEditable(scenario)) {
      return {
        ok: false,
        error:
          scenario === "actual"
            ? "Actuals come from sales orders and posted expenses; they cannot be typed in here."
            : `"${scenario}" is not a scenario this report can save.`,
        saved: 0,
        cleared: 0,
      };
    }

    const month = Number(rawMonth);
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return { ok: false, error: `"${rawMonth}" is not a month.`, saved: 0, cleared: 0 };
    }
    if (!costCenterId) {
      return { ok: false, error: `Malformed cell reference "${keys[i]}".`, saved: 0, cleared: 0 };
    }

    const amount = toAmount(amounts[i] ?? "");
    if (amount === null) {
      return {
        ok: false,
        error: `"${amounts[i]}" is not a number. Leave a cell blank or key 0 to clear it.`,
        saved: 0,
        cleared: 0,
      };
    }

    /**
     * A zero is DELETED rather than stored.
     *
     * A missing plan row and a plan row holding zero render identically —
     * both are 0.00 on the statement — so keeping the row buys nothing and
     * costs a table that accumulates one dead row for every cell anyone
     * ever typed in and thought better of.
     */
    if (amount === 0) {
      removals.push({ scenario, month, costCenterId });
      continue;
    }

    upserts.push({
      scenario,
      year,
      month,
      cost_center_id: costCenterId,
      amount,
    });
  }

  const supabase = await createClient();

  if (upserts.length > 0) {
    const { error } = await supabase
      .from("plan_lines")
      .upsert(upserts, { onConflict: "scenario,year,month,cost_center_id" });
    if (error) {
      return { ok: false, error: error.message, saved: 0, cleared: 0 };
    }
  }

  /**
   * Deleted one at a time rather than with a single `in` filter: the key
   * is a triple, and PostgREST cannot express "any of these combinations"
   * without a filter that would also match rows sharing only a month.
   * Deleting the wrong plan line is worse than three extra round trips.
   */
  let cleared = 0;
  for (const removal of removals) {
    const { error, count } = await supabase
      .from("plan_lines")
      .delete({ count: "exact" })
      .eq("scenario", removal.scenario)
      .eq("year", year)
      .eq("month", removal.month)
      .eq("cost_center_id", removal.costCenterId);

    if (error) {
      return { ok: false, error: error.message, saved: upserts.length, cleared };
    }
    cleared += count ?? 0;
  }

  revalidatePath("/reports/pnl");
  // The dashboard's revenue chart falls back actual -> forecast -> budget,
  // so a plan change moves it too.
  revalidatePath("/dashboard");
  revalidatePath("/planning/budget-forecast");

  return { ok: true, error: null, saved: upserts.length, cleared };
}

/**
 * Accepts what people actually type: thousands separators, a leading ฿,
 * and parentheses for a negative, which is how accountants write one.
 * Returns null for anything else rather than guessing at zero.
 */
function toAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return 0;

  const negated = /^\(.*\)$/.test(trimmed);
  const cleaned = trimmed.replace(/[()฿,\s]/g, "");
  if (cleaned === "" || cleaned === "-") return 0;

  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;

  return Math.round((negated ? -value : value) * 100) / 100;
}
