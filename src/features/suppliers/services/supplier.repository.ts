import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type SupplierRow = Database["public"]["Tables"]["suppliers"]["Row"];
export type SupplierInsert = Omit<Database["public"]["Tables"]["suppliers"]["Insert"], "company_id">;

/** Only file that knows the `suppliers` table name/columns. */
export async function listSuppliers(companyId: string, opts: { search?: string } = {}): Promise<SupplierRow[]> {
  const supabase = await createClient();

  let query = supabase
    .from("suppliers")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (opts.search) {
    query = query.ilike("name", `%${opts.search}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Could not list suppliers: ${error.message}`);
  return data ?? [];
}

export async function getSupplier(companyId: string, supplierId: string): Promise<SupplierRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("suppliers")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", supplierId)
    .maybeSingle();

  if (error) throw new Error(`Could not load supplier: ${error.message}`);
  return data;
}

export async function createSupplier(companyId: string, input: SupplierInsert): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("suppliers").insert({ ...input, company_id: companyId });
  if (error) throw new Error(`Could not create supplier: ${error.message}`);
}

export async function updateSupplier(
  companyId: string,
  supplierId: string,
  input: Partial<SupplierInsert>
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("suppliers")
    .update(input)
    .eq("company_id", companyId)
    .eq("id", supplierId);
  if (error) throw new Error(`Could not update supplier: ${error.message}`);
}

export async function deleteSupplier(companyId: string, supplierId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("suppliers").delete().eq("company_id", companyId).eq("id", supplierId);
  if (error) throw new Error(`Could not delete supplier: ${error.message}`);
}

/**
 * CSV import path. Supplier code is the natural key — a code match updates
 * that supplier. Rows are also matched by name as a fallback so files made
 * before codes existed still update rather than duplicate.
 */
export async function upsertSuppliersByName(companyId: string, rows: SupplierInsert[]): Promise<number> {
  const supabase = await createClient();

  const { data: existing, error: listError } = await supabase
    .from("suppliers")
    .select("id, code, name")
    .eq("company_id", companyId);
  if (listError) throw new Error(`Could not check existing suppliers: ${listError.message}`);

  const idByCode = new Map(
    (existing ?? []).filter((s) => s.code).map((s) => [s.code!.toLowerCase(), s.id])
  );
  const idByName = new Map((existing ?? []).map((s) => [s.name.toLowerCase(), s.id]));
  const inserts: SupplierInsert[] = [];
  const updates: { id: string; input: SupplierInsert }[] = [];

  for (const row of rows) {
    const existingId =
      (row.code ? idByCode.get(row.code.toLowerCase()) : undefined) ?? idByName.get(row.name.toLowerCase());
    if (existingId) {
      updates.push({ id: existingId, input: row });
    } else {
      inserts.push(row);
    }
  }

  if (inserts.length > 0) {
    const { error } = await supabase
      .from("suppliers")
      .insert(inserts.map((r) => ({ ...r, company_id: companyId })));
    if (error) throw new Error(`Could not import suppliers: ${error.message}`);
  }

  for (const { id, input } of updates) {
    const { error } = await supabase.from("suppliers").update(input).eq("company_id", companyId).eq("id", id);
    if (error) throw new Error(`Could not update supplier "${input.name}": ${error.message}`);
  }

  return rows.length;
}
