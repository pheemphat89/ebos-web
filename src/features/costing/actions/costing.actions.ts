"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import {
  addCostEntry,
  addCostEntriesBulk,
  getCostImportLookups,
  type CostEntryInput,
} from "../services/costing.service";

export interface CostEntryFormState {
  error: string | null;
  saved: boolean;
}

function parseCost(formData: FormData, field: string): number | { error: string } {
  const raw = String(formData.get(field) ?? "").trim();
  if (raw === "") return 0;
  const parsed = Number(raw);
  if (Number.isNaN(parsed) || parsed < 0) {
    return { error: `${field.replace("_", " ")} must be a non-negative number.` };
  }
  return parsed;
}

export async function addCostEntryAction(
  _prev: CostEntryFormState,
  formData: FormData
): Promise<CostEntryFormState> {
  const productId = String(formData.get("product_id") ?? "");
  if (!productId) return { error: "Choose a product.", saved: false };

  const supplierIdRaw = String(formData.get("supplier_id") ?? "");
  const supplierId = supplierIdRaw || null;

  const fields = ["purchase_cost", "freight_cost", "duty_cost", "handling_cost", "overhead_cost"] as const;
  const values: number[] = [];
  for (const field of fields) {
    const parsed = parseCost(formData, field);
    if (typeof parsed !== "number") return { error: parsed.error, saved: false };
    values.push(parsed);
  }
  const [purchaseCost, freightCost, dutyCost, handlingCost, overheadCost] = values as [
    number, number, number, number, number,
  ];

  if (purchaseCost === 0) return { error: "Purchase cost is required.", saved: false };

  const { companyId } = await requireCompanySession();
  try {
    await addCostEntry(companyId, {
      productId,
      supplierId,
      purchaseCost,
      freightCost,
      dutyCost,
      handlingCost,
      overheadCost,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save cost entry.", saved: false };
  }

  revalidatePath("/costing");
  return { error: null, saved: true };
}

export interface CsvImportState {
  error: string | null;
  imported: number | null;
}

export async function importCostEntriesAction(
  _prev: CsvImportState,
  formData: FormData
): Promise<CsvImportState> {
  const raw = String(formData.get("rows") ?? "");
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    return { error: "Could not read the uploaded rows.", imported: null };
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return { error: "No rows to import.", imported: null };
  }
  if (rows.length > 1000) {
    return { error: "Import is limited to 1,000 rows at a time.", imported: null };
  }

  const { companyId } = await requireCompanySession();
  const { productIdBySku, supplierIdByName } = await getCostImportLookups(companyId);

  const entries: CostEntryInput[] = [];
  for (const [i, row] of rows.entries()) {
    if (typeof row !== "object" || row === null) {
      return { error: `Row ${i + 1} is not valid.`, imported: null };
    }
    const r = row as Record<string, unknown>;

    const sku = String(r.sku ?? "").trim();
    if (!sku) return { error: `Row ${i + 1}: sku is required.`, imported: null };
    const productId = productIdBySku.get(sku.toLowerCase());
    if (!productId) {
      return { error: `Row ${i + 1}: no product with SKU "${sku}" — import products first.`, imported: null };
    }

    const supplierName = String(r.supplier ?? "").trim();
    let supplierId: string | null = null;
    if (supplierName) {
      supplierId = supplierIdByName.get(supplierName.toLowerCase()) ?? null;
      if (!supplierId) {
        return {
          error: `Row ${i + 1}: no supplier named "${supplierName}" — import suppliers first or leave the column blank.`,
          imported: null,
        };
      }
    }

    const costs: number[] = [];
    for (const field of ["purchase_cost", "freight_cost", "duty_cost", "handling_cost", "overhead_cost"]) {
      const cellRaw = String(r[field] ?? "").trim();
      const value = cellRaw === "" ? 0 : Number(cellRaw);
      if (Number.isNaN(value) || value < 0) {
        return { error: `Row ${i + 1}: ${field.replace("_", " ")} must be a non-negative number.`, imported: null };
      }
      costs.push(value);
    }
    const [purchaseCost, freightCost, dutyCost, handlingCost, overheadCost] = costs as [
      number, number, number, number, number,
    ];
    if (purchaseCost === 0) {
      return { error: `Row ${i + 1}: purchase_cost is required.`, imported: null };
    }

    entries.push({ productId, supplierId, purchaseCost, freightCost, dutyCost, handlingCost, overheadCost });
  }

  try {
    const imported = await addCostEntriesBulk(companyId, entries);
    revalidatePath("/costing");
    return { error: null, imported };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Import failed.", imported: null };
  }
}
