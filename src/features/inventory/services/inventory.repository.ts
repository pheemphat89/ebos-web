import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type MovementRow = Database["public"]["Tables"]["inventory_movements"]["Row"];
export type MovementType = MovementRow["movement_type"];

/**
 * Only file that knows the `inventory_movements` table. Stock on hand is
 * never stored directly — it's always sum(quantity_delta) over this
 * append-only ledger, so every change (purchase receipt, sale fulfillment,
 * manual count correction) is independently auditable. Purchasing and
 * Sales actions call recordMovement rather than writing rows themselves.
 */
export async function recordMovement(
  companyId: string,
  input: {
    productId: string;
    movementType: MovementType;
    quantityDelta: number;
    reference?: string | null;
    note?: string | null;
  }
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("inventory_movements").insert({
    company_id: companyId,
    product_id: input.productId,
    movement_type: input.movementType,
    quantity_delta: input.quantityDelta,
    reference: input.reference ?? null,
    note: input.note ?? null,
  });

  if (error) throw new Error(`Could not record inventory movement: ${error.message}`);
}

/** Stock on hand for every product, aggregated from the movement ledger. */
export async function getStockLevels(companyId: string): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_movements")
    .select("product_id, quantity_delta")
    .eq("company_id", companyId);

  if (error) throw new Error(`Could not load stock levels: ${error.message}`);

  const levels = new Map<string, number>();
  for (const row of data ?? []) {
    levels.set(row.product_id, (levels.get(row.product_id) ?? 0) + row.quantity_delta);
  }
  return levels;
}

export async function getStockOnHand(companyId: string, productId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_movements")
    .select("quantity_delta")
    .eq("company_id", companyId)
    .eq("product_id", productId);

  if (error) throw new Error(`Could not load stock for product: ${error.message}`);
  return (data ?? []).reduce((sum, row) => sum + row.quantity_delta, 0);
}

export async function listMovements(companyId: string, productId: string): Promise<MovementRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_movements")
    .select("*")
    .eq("company_id", companyId)
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load movement history: ${error.message}`);
  return data ?? [];
}

/** Every movement across every product — the company-wide Stock Movement report. Capped to the most recent 200 so the page stays fast as the ledger grows. */
export async function listAllMovements(companyId: string): Promise<MovementRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_movements")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load stock movements: ${error.message}`);
  return data ?? [];
}
