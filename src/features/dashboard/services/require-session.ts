import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDashboardViewModel, type DashboardViewModel } from "./dashboard.service";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * First-time-login provisioning: there's no separate onboarding UI in
 * this 1st draft, so a signed-up user with no company membership yet
 * gets a default one created on their first dashboard visit instead of
 * hitting a dead end. Requires the insert policies in
 * schema-signup-policies.sql — without them RLS silently blocks this.
 */
async function provisionDefaultCompany(supabase: SupabaseServerClient, userId: string, userEmail: string): Promise<string> {
  const companyName = userEmail.includes("@") ? `${userEmail.split("@")[0]}'s Company` : "My Company";

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .insert({ name: companyName, plan_id: "ant" })
    .select("id")
    .single();

  if (companyError || !company) {
    throw new Error(`Could not provision a company for ${userEmail}: ${companyError?.message}`);
  }

  const { error: membershipError } = await supabase
    .from("user_company_roles")
    .insert({ user_id: userId, company_id: company.id, role_id: "owner" });

  if (membershipError) {
    throw new Error(`Could not link ${userEmail} to their new company: ${membershipError.message}`);
  }

  return company.id;
}

export interface DashboardSession {
  userEmail: string;
  userDisplayName: string;
  data: DashboardViewModel;
}

export interface CompanySession {
  userId: string;
  companyId: string;
}

/**
 * Lighter sibling of requireDashboardSession for Server Actions: mutations
 * only need to know *which company* to scope the write to — loading the
 * full dashboard view model (modules, agents, limits) for every form
 * submit would be wasted queries.
 */
export async function requireCompanySession(): Promise<CompanySession> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("user_company_roles")
    .select("company_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership) {
    // Actions are only reachable from pages that already provisioned a
    // company via requireDashboardSession; a missing membership here means
    // the session is stale — send them back through the normal flow.
    redirect("/dashboard");
  }

  return { userId: user.id, companyId: membership.company_id };
}

/**
 * Every page behind (app)/ needs the same three things: confirm the
 * session, resolve the active company, load its dashboard view model.
 * Extracted here once module/agent/data-sources/settings pages needed the
 * exact same three steps that dashboard/page.tsx already had — a second
 * copy would have been a second place to keep the redirect logic in sync.
 */
export async function requireDashboardSession(): Promise<DashboardSession> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // TODO(multi-company): once a company switcher exists, read the active
  // company from a cookie/session value instead of always taking the
  // first membership row. Tracked alongside the brand/branch limit work.
  const { data: membership } = await supabase
    .from("user_company_roles")
    .select("company_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const companyId =
    membership?.company_id ?? (await provisionDefaultCompany(supabase, user.id, user.email ?? "there"));
  const data = await getDashboardViewModel(companyId);

  return {
    userEmail: user.email ?? "",
    userDisplayName: user.email?.split("@")[0] ?? "there",
    data,
  };
}
