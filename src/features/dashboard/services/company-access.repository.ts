import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CompanyAccessContext, PlanId } from "@/domain/plans/plan.types";

/**
 * Infrastructure adapter. This is the ONLY file that knows the Supabase
 * table/view names (companies, v_company_usage). Every other layer talks
 * to CompanyAccessContext, a plain domain type — so switching database
 * providers later touches this file only, not the domain or UI layers.
 */
export async function getCompanyAccessContext(
  companyId: string
): Promise<CompanyAccessContext> {
  const supabase = await createClient();

  const [{ data: company, error: companyError }, { data: usage, error: usageError }] =
    await Promise.all([
      supabase.from("companies").select("name, plan_id").eq("id", companyId).single(),
      supabase.from("v_company_usage").select("*").eq("company_id", companyId).single(),
    ]);

  if (companyError || !company) {
    throw new Error(`Could not load company ${companyId}: ${companyError?.message}`);
  }
  if (usageError || !usage) {
    throw new Error(`Could not load usage for company ${companyId}: ${usageError?.message}`);
  }

  return {
    companyId,
    companyName: company.name,
    planId: company.plan_id as PlanId,
    usage: {
      brands: usage.brands,
      users: usage.users,
      branches: usage.branches,
    },
  };
}
