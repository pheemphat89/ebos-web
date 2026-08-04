import "server-only";
import { createClient } from "@/lib/supabase/server";
import { landedCost, marginPct, unitProfit } from "@/domain/costing/cost.calc";
import type { Database } from "@/lib/supabase/database.types";

type ProductCostRow = Database["public"]["Tables"]["product_costs"]["Row"];

export interface CostingLineViewModel {
  productId: string;
  sku: string;
  productName: string;
  sellingPrice: number | null;
  supplierName: string | null;
  purchaseCost: number;
  freightCost: number;
  dutyCost: number;
  handlingCost: number;
  overheadCost: number;
  landedCost: number;
  marginPct: number | null;
  unitProfit: number | null;
  costedAt: string;
}

export interface CostingViewModel {
  lines: CostingLineViewModel[];
  uncostedProducts: { id: string; sku: string; name: string }[];
}

/**
 * Read model for /costing: every product with its LATEST cost snapshot,
 * landed cost + margin computed by the domain layer (never in the
 * component tree), plus which products have no cost entry yet so the page
 * can prompt for them.
 */
export async function getCostingViewModel(companyId: string): Promise<CostingViewModel> {
  const supabase = await createClient();

  const [{ data: products, error: productsError }, { data: costs, error: costsError }, { data: suppliers }] =
    await Promise.all([
      supabase
        .from("products")
        .select("id, sku, name, selling_price")
        .eq("company_id", companyId)
        .eq("status", "active")
        .order("name"),
      supabase
        .from("product_costs")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false }),
      supabase.from("suppliers").select("id, name").eq("company_id", companyId),
    ]);

  if (productsError) throw new Error(`Could not load products for costing: ${productsError.message}`);
  if (costsError) throw new Error(`Could not load cost entries: ${costsError.message}`);

  const supplierNames = new Map((suppliers ?? []).map((s) => [s.id, s.name]));

  // costs are ordered newest-first, so the first row seen per product is
  // its latest snapshot.
  const latestByProduct = new Map<string, ProductCostRow>();
  for (const cost of costs ?? []) {
    if (!latestByProduct.has(cost.product_id)) {
      latestByProduct.set(cost.product_id, cost);
    }
  }

  const lines: CostingLineViewModel[] = [];
  const uncostedProducts: CostingViewModel["uncostedProducts"] = [];

  for (const product of products ?? []) {
    const cost = latestByProduct.get(product.id);
    if (!cost) {
      uncostedProducts.push({ id: product.id, sku: product.sku, name: product.name });
      continue;
    }

    const components = {
      purchaseCost: cost.purchase_cost,
      freightCost: cost.freight_cost,
      dutyCost: cost.duty_cost,
      handlingCost: cost.handling_cost,
      overheadCost: cost.overhead_cost,
    };
    const landed = landedCost(components);

    lines.push({
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      sellingPrice: product.selling_price,
      supplierName: cost.supplier_id ? supplierNames.get(cost.supplier_id) ?? null : null,
      purchaseCost: cost.purchase_cost,
      freightCost: cost.freight_cost,
      dutyCost: cost.duty_cost,
      handlingCost: cost.handling_cost,
      overheadCost: cost.overhead_cost,
      landedCost: landed,
      marginPct: marginPct(product.selling_price, landed),
      unitProfit: unitProfit(product.selling_price, landed),
      costedAt: cost.created_at,
    });
  }

  return { lines, uncostedProducts };
}

/**
 * Called when a Purchase Order is received (see purchasing.repository.ts).
 * A PO only captures a per-unit cost, not the freight/duty/handling/
 * overhead breakdown — those default to 0 here and stay available for the
 * manual costing form when a fuller breakdown is known.
 */
export async function createCostEntryFromReceipt(
  companyId: string,
  input: { productId: string; supplierId: string; purchaseCost: number }
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("product_costs").insert({
    company_id: companyId,
    product_id: input.productId,
    supplier_id: input.supplierId,
    purchase_cost: input.purchaseCost,
  });
  if (error) throw new Error(`Could not record cost entry from PO receipt: ${error.message}`);
}

export interface CostEntryInput {
  productId: string;
  supplierId: string | null;
  purchaseCost: number;
  freightCost: number;
  dutyCost: number;
  handlingCost: number;
  overheadCost: number;
}

/**
 * CSV import path: rows arrive keyed by SKU and supplier *name* (what a
 * human puts in a spreadsheet), so the import resolves them to ids here.
 * Returns lookup maps the action uses to reject unknown SKUs per-row
 * before anything is written.
 */
export async function getCostImportLookups(companyId: string): Promise<{
  productIdBySku: Map<string, string>;
  supplierIdByName: Map<string, string>;
}> {
  const supabase = await createClient();
  const [{ data: products, error: productsError }, { data: suppliers, error: suppliersError }] =
    await Promise.all([
      supabase.from("products").select("id, sku").eq("company_id", companyId),
      supabase.from("suppliers").select("id, name").eq("company_id", companyId),
    ]);

  if (productsError) throw new Error(`Could not load products: ${productsError.message}`);
  if (suppliersError) throw new Error(`Could not load suppliers: ${suppliersError.message}`);

  return {
    productIdBySku: new Map((products ?? []).map((p) => [p.sku.toLowerCase(), p.id])),
    supplierIdByName: new Map((suppliers ?? []).map((s) => [s.name.toLowerCase(), s.id])),
  };
}

export async function addCostEntriesBulk(companyId: string, entries: CostEntryInput[]): Promise<number> {
  const supabase = await createClient();
  const { error } = await supabase.from("product_costs").insert(
    entries.map((e) => ({
      company_id: companyId,
      product_id: e.productId,
      supplier_id: e.supplierId,
      purchase_cost: e.purchaseCost,
      freight_cost: e.freightCost,
      duty_cost: e.dutyCost,
      handling_cost: e.handlingCost,
      overhead_cost: e.overheadCost,
    }))
  );

  if (error) throw new Error(`Could not import cost entries: ${error.message}`);
  return entries.length;
}

export async function addCostEntry(
  companyId: string,
  input: {
    productId: string;
    supplierId: string | null;
    purchaseCost: number;
    freightCost: number;
    dutyCost: number;
    handlingCost: number;
    overheadCost: number;
  }
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("product_costs").insert({
    company_id: companyId,
    product_id: input.productId,
    supplier_id: input.supplierId,
    purchase_cost: input.purchaseCost,
    freight_cost: input.freightCost,
    duty_cost: input.dutyCost,
    handling_cost: input.handlingCost,
    overhead_cost: input.overheadCost,
  });

  if (error) throw new Error(`Could not add cost entry: ${error.message}`);
}
