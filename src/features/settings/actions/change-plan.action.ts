"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { ALL_PLAN_IDS } from "@/domain/plans/plan.catalog";
import type { PlanId } from "@/domain/plans/plan.types";
import { updateCompanyPlan } from "../services/company.repository";

function isPlanId(value: string): value is PlanId {
  return (ALL_PLAN_IDS as readonly string[]).includes(value);
}

/**
 * Self-serve plan switching. No payment step yet — billing is a future
 * phase (see PRD); until then the plan on the company row is the source
 * of truth and members may change it freely from Settings.
 */
export async function changePlanAction(formData: FormData): Promise<void> {
  const planRaw = String(formData.get("plan_id") ?? "");
  if (!isPlanId(planRaw)) {
    throw new Error(`Unknown plan: ${planRaw}`);
  }

  const { companyId } = await requireCompanySession();
  await updateCompanyPlan(companyId, planRaw);

  // Plan gating touches every page: sidebar locks, dashboard modules,
  // agents, data sources. Revalidate the shell's main routes.
  revalidatePath("/", "layout");
}
