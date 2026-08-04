"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import {
  createCampaign,
  updateCampaign,
  deleteCampaign,
  importCampaigns,
  type CampaignInsert,
} from "../services/campaign.repository";

export interface CampaignFormState {
  error: string | null;
}

function parseAmount(raw: string, label: string): number | { error: string } {
  if (raw.trim() === "") return 0;
  const value = Number(raw);
  if (Number.isNaN(value) || value < 0) return { error: `${label} must be a non-negative number.` };
  return value;
}

function parseCampaignForm(formData: FormData): { input: CampaignInsert } | { error: string } {
  const name = String(formData.get("name") ?? "").trim();
  const channel = String(formData.get("channel") ?? "").trim();
  const startDate = String(formData.get("start_date") ?? "").trim();
  const endDate = String(formData.get("end_date") ?? "").trim();

  if (!name) return { error: "Campaign name is required." };
  if (!channel) return { error: "Channel is required." };
  if (!startDate) return { error: "Start date is required." };

  const budget = parseAmount(String(formData.get("budget") ?? ""), "Budget");
  if (typeof budget === "object") return budget;
  const spend = parseAmount(String(formData.get("spend") ?? ""), "Spend");
  if (typeof spend === "object") return spend;
  const attributedRevenue = parseAmount(String(formData.get("attributed_revenue") ?? ""), "Attributed revenue");
  if (typeof attributedRevenue === "object") return attributedRevenue;

  return {
    input: {
      name,
      channel,
      start_date: startDate,
      end_date: endDate || null,
      budget,
      spend,
      attributed_revenue: attributedRevenue,
    },
  };
}

export async function createCampaignAction(_prev: CampaignFormState, formData: FormData): Promise<CampaignFormState> {
  const parsed = parseCampaignForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  try {
    await createCampaign(companyId, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create campaign." };
  }

  revalidatePath("/marketing");
  redirect("/marketing");
}

export async function updateCampaignAction(
  id: string,
  _prev: CampaignFormState,
  formData: FormData
): Promise<CampaignFormState> {
  const parsed = parseCampaignForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  try {
    await updateCampaign(companyId, id, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update campaign." };
  }

  revalidatePath("/marketing");
  redirect("/marketing");
}

export async function deleteCampaignAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await deleteCampaign(companyId, id);
  revalidatePath("/marketing");
  redirect("/marketing");
}

export interface CsvImportState {
  error: string | null;
  imported: number | null;
}

export async function importCampaignsAction(_prev: CsvImportState, formData: FormData): Promise<CsvImportState> {
  const raw = String(formData.get("rows") ?? "");
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    return { error: "Could not read the uploaded rows.", imported: null };
  }

  if (!Array.isArray(rows) || rows.length === 0) return { error: "No rows to import.", imported: null };
  if (rows.length > 1000) return { error: "Import is limited to 1,000 rows at a time.", imported: null };

  const inputs: CampaignInsert[] = [];
  for (const [i, row] of rows.entries()) {
    if (typeof row !== "object" || row === null) return { error: `Row ${i + 1} is not valid.`, imported: null };
    const r = row as Record<string, unknown>;

    const name = String(r.name ?? "").trim();
    const channel = String(r.channel ?? "").trim();
    const startDate = String(r.start_date ?? "").trim();
    if (!name) return { error: `Row ${i + 1}: name is required.`, imported: null };
    if (!channel) return { error: `Row ${i + 1}: channel is required.`, imported: null };
    if (!startDate) return { error: `Row ${i + 1}: start_date is required.`, imported: null };

    const budget = parseAmount(String(r.budget ?? ""), "budget");
    if (typeof budget === "object") return { error: `Row ${i + 1}: ${budget.error}`, imported: null };
    const spend = parseAmount(String(r.spend ?? ""), "spend");
    if (typeof spend === "object") return { error: `Row ${i + 1}: ${spend.error}`, imported: null };
    const attributedRevenue = parseAmount(String(r.attributed_revenue ?? ""), "attributed_revenue");
    if (typeof attributedRevenue === "object") return { error: `Row ${i + 1}: ${attributedRevenue.error}`, imported: null };

    inputs.push({
      name,
      channel,
      start_date: startDate,
      end_date: String(r.end_date ?? "").trim() || null,
      budget,
      spend,
      attributed_revenue: attributedRevenue,
    });
  }

  const { companyId } = await requireCompanySession();
  try {
    const imported = await importCampaigns(companyId, inputs);
    revalidatePath("/marketing");
    return { error: null, imported };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Import failed.", imported: null };
  }
}
