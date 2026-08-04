import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type ProductInsert = Omit<Database["public"]["Tables"]["products"]["Insert"], "company_id">;

export interface ProductListResult {
  products: ProductRow[];
  total: number;
}

const PAGE_SIZE = 20;

/**
 * Only file that knows the `products` table name/columns. RLS already
 * scopes every query to companies the user belongs to; the explicit
 * company_id filters here are defense-in-depth plus what makes the
 * queries index-friendly (idx_products_company).
 */
export async function listProducts(
  companyId: string,
  opts: { search?: string; page?: number } = {}
): Promise<ProductListResult> {
  const supabase = await createClient();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;

  let query = supabase
    .from("products")
    .select("*", { count: "exact" })
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (opts.search) {
    query = query.or(`name.ilike.%${opts.search}%,sku.ilike.%${opts.search}%,barcode.ilike.%${opts.search}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Could not list products: ${error.message}`);

  return { products: data ?? [], total: count ?? 0 };
}

export async function getProduct(companyId: string, productId: string): Promise<ProductRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", productId)
    .maybeSingle();

  if (error) throw new Error(`Could not load product: ${error.message}`);
  return data;
}

export async function createProduct(companyId: string, input: ProductInsert): Promise<ProductRow> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({ ...input, company_id: companyId })
    .select("*")
    .single();

  if (error) throw new Error(`Could not create product: ${error.message}`);
  return data;
}

export async function updateProduct(
  companyId: string,
  productId: string,
  input: Partial<ProductInsert>
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("company_id", companyId)
    .eq("id", productId);

  if (error) throw new Error(`Could not update product: ${error.message}`);
}

export async function deleteProduct(companyId: string, productId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("company_id", companyId).eq("id", productId);
  if (error) throw new Error(`Could not delete product: ${error.message}`);
}

/** Every product for the company, unpaginated — export only. */
export async function listAllProducts(companyId: string): Promise<ProductRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("company_id", companyId)
    .order("sku");

  if (error) throw new Error(`Could not export products: ${error.message}`);
  return data ?? [];
}

/**
 * Average landed cost per product across its cost entries. This is the
 * "Product Cost" column on the list — once Purchasing exists it becomes
 * the average across received PO lines instead; the UI labels it as an
 * average either way so the swap is invisible to users.
 */
export async function getAverageCosts(companyId: string): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_costs")
    .select("product_id, purchase_cost, freight_cost, duty_cost, handling_cost, overhead_cost")
    .eq("company_id", companyId);

  if (error) throw new Error(`Could not load product costs: ${error.message}`);

  const sums = new Map<string, { total: number; count: number }>();
  for (const row of data ?? []) {
    const landed =
      row.purchase_cost + row.freight_cost + row.duty_cost + row.handling_cost + row.overhead_cost;
    const entry = sums.get(row.product_id) ?? { total: 0, count: 0 };
    entry.total += landed;
    entry.count += 1;
    sums.set(row.product_id, entry);
  }

  return new Map([...sums].map(([id, { total, count }]) => [id, total / count]));
}

/** Lowercased SKUs that already exist — lets the import distinguish creates from updates. */
export async function getExistingSkus(companyId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select("sku").eq("company_id", companyId);
  if (error) throw new Error(`Could not check existing SKUs: ${error.message}`);
  return new Set((data ?? []).map((p) => p.sku.toLowerCase()));
}

/** CSV import path: insert-or-update keyed on (company_id, sku). */
export async function upsertProductsBySku(companyId: string, rows: ProductInsert[]): Promise<number> {
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("products")
    .upsert(
      rows.map((r) => ({ ...r, company_id: companyId })),
      { onConflict: "company_id,sku", count: "exact" }
    );

  if (error) throw new Error(`Could not import products: ${error.message}`);
  return count ?? rows.length;
}

export const PRODUCTS_PAGE_SIZE = PAGE_SIZE;
