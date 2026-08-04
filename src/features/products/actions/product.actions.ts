"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProduct,
  getExistingSkus,
  upsertProductsBySku,
  type ProductInsert,
} from "../services/product.repository";

export interface ProductFormState {
  error: string | null;
}

const INVENTORY_MODELS = ["FIFO", "FEFO", "LIFO", "AVERAGE"] as const;
type InventoryModel = (typeof INVENTORY_MODELS)[number];

function parseInventoryModel(value: string): InventoryModel {
  return (INVENTORY_MODELS as readonly string[]).includes(value) ? (value as InventoryModel) : "FIFO";
}

function parseOptionalDate(raw: string, label: string): string | null | { error: string } {
  if (raw === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(raw))) {
    return { error: `${label} must be a date in YYYY-MM-DD format.` };
  }
  return raw;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseProductForm(formData: FormData): { input: ProductInsert } | { error: string } {
  const sku = String(formData.get("sku") ?? "").trim();
  const barcode = String(formData.get("barcode") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const division = String(formData.get("division") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const inventoryModel = parseInventoryModel(String(formData.get("inventory_model") ?? ""));
  const priceRaw = String(formData.get("selling_price") ?? "").trim();
  const status = formData.get("status") === "archived" ? ("archived" as const) : ("active" as const);

  if (!sku) return { error: "SKU is required." };
  if (!barcode) return { error: "Barcode is required." };
  if (!name) return { error: "Model name is required." };
  if (!unit) return { error: "Unit is required." };
  if (priceRaw === "") return { error: "Selling price is required." };

  const selling_price = Number(priceRaw);
  if (Number.isNaN(selling_price) || selling_price < 0) {
    return { error: "Selling price must be a non-negative number." };
  }

  const mfd = parseOptionalDate(String(formData.get("mfd") ?? "").trim(), "MFD");
  if (typeof mfd === "object" && mfd !== null) return mfd;
  const exp = parseOptionalDate(String(formData.get("exp") ?? "").trim(), "EXP");
  if (typeof exp === "object" && exp !== null) return exp;
  const eol = parseOptionalDate(String(formData.get("eol_date") ?? "").trim(), "End of life date");
  if (typeof eol === "object" && eol !== null) return eol;

  return {
    input: {
      sku,
      barcode,
      name,
      category: category || null,
      division: division || null,
      unit,
      inventory_model: inventoryModel,
      mfd,
      exp,
      selling_price,
      eol_date: eol,
      status,
    },
  };
}

export async function createProductAction(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const parsed = parseProductForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  // Launch date auto-follows the first time a product is active.
  if (parsed.input.status === "active") {
    parsed.input.launch_date = todayIso();
  }

  const { companyId } = await requireCompanySession();
  try {
    await createProduct(companyId, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create product." };
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function updateProductAction(
  productId: string,
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const parsed = parseProductForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  try {
    // Launch date is "first active status date": set once, never moved.
    const existing = await getProduct(companyId, productId);
    if (existing && !existing.launch_date && parsed.input.status === "active") {
      parsed.input.launch_date = todayIso();
    }
    await updateProduct(companyId, productId, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update product." };
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function deleteProductAction(productId: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await deleteProduct(companyId, productId);
  revalidatePath("/products");
  redirect("/products");
}

export interface CsvImportState {
  error: string | null;
  imported: number | null;
}

/**
 * Receives already-parsed rows from the client (the browser reads the
 * file; no file lands on the server). Validates every row before writing
 * anything so a bad row rejects the whole batch rather than importing half.
 */
export async function importProductsAction(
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

  const inputs: ProductInsert[] = [];
  for (const [i, row] of rows.entries()) {
    if (typeof row !== "object" || row === null) {
      return { error: `Row ${i + 1} is not valid.`, imported: null };
    }
    const r = row as Record<string, unknown>;
    const sku = String(r.sku ?? "").trim();
    const barcode = String(r.barcode ?? "").trim();
    const name = String(r.name ?? "").trim();
    const unit = String(r.unit ?? "").trim();
    const priceRaw = String(r.selling_price ?? "").trim();

    if (!sku) return { error: `Row ${i + 1}: sku is required.`, imported: null };
    if (!barcode) return { error: `Row ${i + 1}: barcode is required.`, imported: null };
    if (!name) return { error: `Row ${i + 1}: name is required.`, imported: null };
    if (!unit) return { error: `Row ${i + 1}: unit is required.`, imported: null };
    if (priceRaw === "") return { error: `Row ${i + 1}: selling_price is required.`, imported: null };

    const selling_price = Number(priceRaw);
    if (Number.isNaN(selling_price) || selling_price < 0) {
      return { error: `Row ${i + 1}: selling_price must be a non-negative number.`, imported: null };
    }

    const mfd = parseOptionalDate(String(r.mfd ?? "").trim(), "mfd");
    if (typeof mfd === "object" && mfd !== null) return { error: `Row ${i + 1}: ${mfd.error}`, imported: null };
    const exp = parseOptionalDate(String(r.exp ?? "").trim(), "exp");
    if (typeof exp === "object" && exp !== null) return { error: `Row ${i + 1}: ${exp.error}`, imported: null };

    inputs.push({
      sku,
      barcode,
      name,
      category: String(r.category ?? "").trim() || null,
      division: String(r.division ?? "").trim() || null,
      unit,
      inventory_model: parseInventoryModel(String(r.inventory_model ?? "").trim().toUpperCase()),
      mfd,
      exp,
      selling_price,
      status: "active",
    });
  }

  const { companyId } = await requireCompanySession();
  try {
    // Launch date is set only for SKUs that don't exist yet — re-importing
    // an existing product must never move its original launch date. The
    // two groups are upserted separately because PostgREST requires every
    // row in one call to carry the same columns.
    const existingSkus = await getExistingSkus(companyId);
    const today = todayIso();
    const newRows = inputs.filter((p) => !existingSkus.has(p.sku.toLowerCase()));
    const updateRows = inputs.filter((p) => existingSkus.has(p.sku.toLowerCase()));

    let imported = 0;
    if (newRows.length > 0) {
      imported += await upsertProductsBySku(
        companyId,
        newRows.map((p) => ({ ...p, launch_date: today }))
      );
    }
    if (updateRows.length > 0) {
      imported += await upsertProductsBySku(companyId, updateRows);
    }

    revalidatePath("/products");
    return { error: null, imported };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Import failed.", imported: null };
  }
}
