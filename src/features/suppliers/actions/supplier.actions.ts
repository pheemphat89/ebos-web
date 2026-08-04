"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import {
  createSupplier,
  updateSupplier,
  deleteSupplier,
  upsertSuppliersByName,
  type SupplierInsert,
} from "../services/supplier.repository";

export interface SupplierFormState {
  error: string | null;
}

function parseSupplierForm(formData: FormData): { input: SupplierInsert } | { error: string } {
  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const contact_name = String(formData.get("contact_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const registerRaw = String(formData.get("register_date") ?? "").trim();
  const status = formData.get("status") === "archived" ? ("archived" as const) : ("active" as const);

  if (!code) return { error: "Supplier code is required." };
  if (!name) return { error: "Supplier name is required." };

  let register_date: string | undefined;
  if (registerRaw !== "") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(registerRaw) || Number.isNaN(Date.parse(registerRaw))) {
      return { error: "Register date must be a date in YYYY-MM-DD format." };
    }
    register_date = registerRaw;
  }

  return {
    input: {
      code,
      name,
      contact_name: contact_name || null,
      email: email || null,
      phone: phone || null,
      ...(register_date ? { register_date } : {}),
      status,
    },
  };
}

export async function createSupplierAction(
  _prev: SupplierFormState,
  formData: FormData
): Promise<SupplierFormState> {
  const parsed = parseSupplierForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  try {
    await createSupplier(companyId, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create supplier." };
  }

  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function updateSupplierAction(
  supplierId: string,
  _prev: SupplierFormState,
  formData: FormData
): Promise<SupplierFormState> {
  const parsed = parseSupplierForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  try {
    await updateSupplier(companyId, supplierId, parsed.input);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update supplier." };
  }

  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function deleteSupplierAction(supplierId: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await deleteSupplier(companyId, supplierId);
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export interface CsvImportState {
  error: string | null;
  imported: number | null;
}

export async function importSuppliersAction(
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

  const inputs: SupplierInsert[] = [];
  for (const [i, row] of rows.entries()) {
    if (typeof row !== "object" || row === null) {
      return { error: `Row ${i + 1} is not valid.`, imported: null };
    }
    const r = row as Record<string, unknown>;
    const code = String(r.code ?? "").trim();
    const name = String(r.name ?? "").trim();
    if (!code) return { error: `Row ${i + 1}: code is required.`, imported: null };
    if (!name) return { error: `Row ${i + 1}: name is required.`, imported: null };

    const registerRaw = String(r.register_date ?? "").trim();
    let register_date: string | undefined;
    if (registerRaw !== "") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(registerRaw) || Number.isNaN(Date.parse(registerRaw))) {
        return { error: `Row ${i + 1}: register_date must be YYYY-MM-DD.`, imported: null };
      }
      register_date = registerRaw;
    }

    inputs.push({
      code,
      name,
      contact_name: String(r.contact_name ?? "").trim() || null,
      email: String(r.email ?? "").trim() || null,
      phone: String(r.phone ?? "").trim() || null,
      ...(register_date ? { register_date } : {}),
      status: "active",
    });
  }

  const { companyId } = await requireCompanySession();
  try {
    const imported = await upsertSuppliersByName(companyId, inputs);
    revalidatePath("/suppliers");
    return { error: null, imported };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Import failed.", imported: null };
  }
}
