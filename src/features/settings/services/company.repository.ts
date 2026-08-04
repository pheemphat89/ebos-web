import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PlanId } from "@/domain/plans/plan.types";

/** Only file that writes to the `companies` table from the app. */
export async function updateCompanyPlan(companyId: string, planId: PlanId): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("companies")
    .update({ plan_id: planId, plan_started_at: new Date().toISOString() })
    .eq("id", companyId);

  if (error) throw new Error(`Could not change plan: ${error.message}`);
}
