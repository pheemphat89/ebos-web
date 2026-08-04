import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type CampaignRow = Database["public"]["Tables"]["marketing_campaigns"]["Row"];
export type CampaignInsert = Omit<Database["public"]["Tables"]["marketing_campaigns"]["Insert"], "company_id">;

/** Only file that knows the `marketing_campaigns` table. */
export async function listCampaigns(companyId: string): Promise<CampaignRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .select("*")
    .eq("company_id", companyId)
    .order("start_date", { ascending: false });

  if (error) throw new Error(`Could not list campaigns: ${error.message}`);
  return data ?? [];
}

export async function getCampaign(companyId: string, id: string): Promise<CampaignRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load campaign: ${error.message}`);
  return data;
}

export async function createCampaign(companyId: string, input: CampaignInsert): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("marketing_campaigns").insert({ ...input, company_id: companyId });
  if (error) throw new Error(`Could not create campaign: ${error.message}`);
}

export async function updateCampaign(companyId: string, id: string, input: Partial<CampaignInsert>): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("marketing_campaigns")
    .update(input)
    .eq("company_id", companyId)
    .eq("id", id);
  if (error) throw new Error(`Could not update campaign: ${error.message}`);
}

export async function deleteCampaign(companyId: string, id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("marketing_campaigns").delete().eq("company_id", companyId).eq("id", id);
  if (error) throw new Error(`Could not delete campaign: ${error.message}`);
}

/** CSV import: campaigns have no natural unique key, so every import row is a new campaign. */
export async function importCampaigns(companyId: string, rows: CampaignInsert[]): Promise<number> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("marketing_campaigns")
    .insert(rows.map((r) => ({ ...r, company_id: companyId })));
  if (error) throw new Error(`Could not import campaigns: ${error.message}`);
  return rows.length;
}
