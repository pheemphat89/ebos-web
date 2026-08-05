"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { requireGroup } from "@/lib/session";
import { parseCsv } from "@/lib/csv";
import { requiredProductAttrs } from "../types/product-attrs";
import type { ActionState, ImportState } from "./state";
import type { InventoryModel, ProductRow } from "@/database/types/database.types";

/** Mirrors the CHECK constraints on public.products in schema-01-core.sql. */
const INVENTORY_MODELS: readonly InventoryModel[] = ["FIFO", "FEFO", "LIFO", "AVERAGE"];
const PRODUCT_STATUSES = ["active", "archived"] as const;

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function num(form: FormData, key: string): number {
  const raw = text(form, key);
  const value = Number(raw);
  return raw === "" || Number.isNaN(value) ? 0 : value;
}

function date(form: FormData, key: string): string | null {
  const raw = text(form, key);
  return raw === "" ? null : raw;
}

/**
 * Adds a Category, Division or Unit from the "+ add" beside its dropdown.
 *
 * The table name is not taken from the form. It is chosen here from a
 * closed list, because a form field naming a table is a form field naming
 * any table — including user_roles.
 */
export async function createLookupAction(
  _prev: ActionState,
  form: FormData
): Promise<ActionState> {
  await requireGroup("execution");

  const kind = text(form, "kind");
  const table =
    kind === "category" ? "categories" : kind === "division" ? "divisions" : kind === "unit" ? "units" : null;

  if (!table) return { ok: false, error: "Unknown list.", created: null };

  const code = text(form, "code").toUpperCase();
  const nameEn = text(form, "name_en");
  const nameTh = text(form, "name_th") || nameEn;

  if (!code || !nameEn) {
    return { ok: false, error: "Code and English name are both required.", created: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.from(table).insert({
    code,
    name_en: nameEn,
    name_th: nameTh,
    sort_order: 100,
  });

  if (error) {
    return {
      ok: false,
      // 23505 is a unique violation — by far the likeliest failure here,
      // and "already exists" is more useful than the raw constraint name.
      error: error.code === "23505" ? `"${code}" already exists in that list.` : error.message,
      created: null,
    };
  }

  revalidatePath("/execution/product");
  return { ok: true, error: null, created: code };
}

export async function createSupplierAction(
  _prev: ActionState,
  form: FormData
): Promise<ActionState> {
  await requireGroup("execution");

  const code = text(form, "code").toUpperCase();
  const name = text(form, "name");

  if (!code || !name) {
    return { ok: false, error: "Supplier code and name are both required.", created: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("suppliers").insert({
    code,
    name,
    contact_name: text(form, "contact_name") || null,
    phone: text(form, "phone") || null,
    email: text(form, "email") || null,
    tax_id: text(form, "tax_id") || null,
    payment_terms_days: num(form, "payment_terms_days") || 30,
  });

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? `Supplier code "${code}" is already in use.` : error.message,
      created: null,
    };
  }

  revalidatePath("/execution/product");
  revalidatePath("/execution/purchase-order");
  return { ok: true, error: null, created: code };
}

/**
 * Creates a product.
 *
 * The four lookups arrive as ids, not names, so a rename of a category
 * never orphans a product. SKU uniqueness is enforced by the database, not
 * checked here first — a check-then-insert has a race between the two
 * steps, and the constraint does not.
 */
export async function createProductAction(
  _prev: ActionState,
  form: FormData
): Promise<ActionState> {
  await requireGroup("execution");

  const sku = text(form, "sku").toUpperCase();
  const modelName = text(form, "model_name");
  const productName = text(form, "product_name");
  const categoryId = text(form, "category_id");
  const unitId = text(form, "unit_id");

  const missing = [
    !sku && "SKU",
    !modelName && "Model name",
    !productName && "Product name",
    !categoryId && "Category",
    !unitId && "Unit",
  ].filter(Boolean);

  if (missing.length > 0) {
    return { ok: false, error: `Required: ${missing.join(", ")}.`, created: null };
  }

  const mfd = date(form, "mfd");
  const exp = date(form, "exp");
  if (mfd && exp && exp < mfd) {
    return { ok: false, error: "Expiry date cannot be before the manufacturing date.", created: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("products").insert({
    sku,
    barcode: text(form, "barcode") || null,
    model_name: modelName,
    product_name: productName,
    description: text(form, "description") || null,
    category_id: categoryId,
    division_id: text(form, "division_id") || null,
    unit_id: unitId,
    supplier_id: text(form, "supplier_id") || null,
    // Validated, not cast. The field is a <select> with fixed options, but
    // a Server Action is a public endpoint and receives whatever is posted
    // to it — the dropdown is not the boundary.
    inventory_model:
      INVENTORY_MODELS.find((m) => m === text(form, "inventory_model")) ?? "FIFO",
    rrp_price_incvat: num(form, "rrp_price_incvat"),
    standard_cost_exvat: num(form, "standard_cost_exvat"),
    reorder_point: num(form, "reorder_point"),
    mfd,
    exp,
    is_premium: text(form, "is_premium") === "yes",
    status: "active",
  });

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? `SKU "${sku}" already exists.` : error.message,
      created: null,
    };
  }

  revalidatePath("/execution/product");
  revalidatePath("/execution/sales");
  return { ok: true, error: null, created: sku };
}

/**
 * Bulk product import from the template CSV.
 *
 * Rows are validated in full BEFORE anything is written, and a single bad
 * row aborts the whole file. A partial import is the worst outcome
 * available here: the operator has no way to know which half landed, and
 * re-uploading the corrected file then duplicates whatever succeeded.
 *
 * Lookup columns arrive as codes and are resolved to ids here, so a
 * spreadsheet never has to contain a uuid.
 */
export async function importProductsAction(
  _prev: ImportState,
  form: FormData
): Promise<ImportState> {
  await requireGroup("execution");

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, inserted: 0, errors: ["Choose a CSV file first."] };
  }

  const parsed = parseCsv(await file.text());
  if ("error" in parsed) return { ok: false, inserted: 0, errors: [parsed.error] };

  const supabase = await createClient();

  const [categories, divisions, units, suppliers] = await Promise.all([
    supabase.from("categories").select("id, code"),
    supabase.from("divisions").select("id, code"),
    supabase.from("units").select("id, code"),
    supabase.from("suppliers").select("id, code"),
  ]);

  const idFor = (
    result: { data: { id: string; code: string }[] | null },
    code: string
  ): string | null =>
    result.data?.find((r) => r.code.toUpperCase() === code.toUpperCase())?.id ?? null;

  const errors: string[] = [];
  const payload: Partial<ProductRow>[] = [];

  parsed.records.forEach((record, index) => {
    const line = index + 2; // +1 for the header, +1 because humans count from 1.
    const get = (key: string) => (record[key] ?? "").trim();

    /**
     * Constrained columns are checked against the allowed values rather
     * than cast to them. A cast would let "fifo" or a typo through to the
     * database, where the CHECK constraint rejects the whole batch with a
     * message naming the constraint instead of the row and the column.
     */
    const oneOf = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
      const raw = get(key);
      if (!raw) return fallback;
      const match = allowed.find((option) => option.toLowerCase() === raw.toLowerCase());
      if (!match) {
        errors.push(`Row ${line}: ${key} must be one of ${allowed.join(", ")} — got "${raw}".`);
        return fallback;
      }
      return match;
    };

    for (const attr of requiredProductAttrs()) {
      if (!get(attr.key)) errors.push(`Row ${line}: ${attr.labelEn} is required.`);
    }

    const categoryId = get("category_code") ? idFor(categories, get("category_code")) : null;
    const unitId = get("unit_code") ? idFor(units, get("unit_code")) : null;
    const divisionId = get("division_code") ? idFor(divisions, get("division_code")) : null;
    const supplierId = get("supplier_code") ? idFor(suppliers, get("supplier_code")) : null;

    if (get("category_code") && !categoryId) errors.push(`Row ${line}: unknown category code "${get("category_code")}".`);
    if (get("unit_code") && !unitId) errors.push(`Row ${line}: unknown unit code "${get("unit_code")}".`);
    if (get("division_code") && !divisionId) errors.push(`Row ${line}: unknown division code "${get("division_code")}".`);
    if (get("supplier_code") && !supplierId) errors.push(`Row ${line}: unknown supplier code "${get("supplier_code")}".`);

    const mfd = get("mfd") || null;
    const exp = get("exp") || null;
    if (mfd && exp && exp < mfd) errors.push(`Row ${line}: EXP is before MFD.`);

    const numberOf = (key: string) => {
      const raw = get(key);
      if (!raw) return 0;
      const value = Number(raw);
      if (Number.isNaN(value)) {
        errors.push(`Row ${line}: "${raw}" in ${key} is not a number.`);
        return 0;
      }
      return value;
    };

    payload.push({
      sku: get("sku").toUpperCase(),
      barcode: get("barcode") || null,
      model_name: get("model_name"),
      product_name: get("product_name"),
      description: get("description") || null,
      category_id: categoryId,
      division_id: divisionId,
      unit_id: unitId,
      supplier_id: supplierId,
      inventory_model: oneOf("inventory_model", INVENTORY_MODELS, "FIFO"),
      rrp_price_incvat: numberOf("rrp_price_incvat"),
      standard_cost_exvat: numberOf("standard_cost_exvat"),
      reorder_point: numberOf("reorder_point"),
      mfd,
      exp,
      is_premium: oneOf("is_premium", ["no", "yes"] as const, "no") === "yes",
      status: oneOf("status", PRODUCT_STATUSES, "active"),
    });
  });

  if (errors.length > 0) {
    return { ok: false, inserted: 0, errors: errors.slice(0, 20) };
  }

  const { error } = await supabase.from("products").insert(payload);
  if (error) {
    return {
      ok: false,
      inserted: 0,
      errors: [
        error.code === "23505"
          ? "One of these SKUs already exists. Nothing was imported."
          : error.message,
      ],
    };
  }

  revalidatePath("/execution/product");
  revalidatePath("/execution/sales");
  return { ok: true, inserted: payload.length, errors: [] };
}
