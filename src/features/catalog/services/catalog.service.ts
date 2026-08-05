import "server-only";
import { fetchAll, worst, type DataState } from "@/database/services/query";
import type {
  BranchRow,
  CostCenterRow,
  LookupRow,
  ProductRow,
  SupplierRow,
} from "@/database/types/database.types";

/**
 * Everything the catalogue screens read: the four lookups that fill the
 * dropdowns, the suppliers behind them, and the products themselves.
 */

export interface CatalogLookups {
  categories: LookupRow[];
  divisions: LookupRow[];
  units: LookupRow[];
  branches: BranchRow[];
  suppliers: SupplierRow[];
  readiness: DataState<unknown>["readiness"];
  message: string | null;
}

export async function getLookups(): Promise<CatalogLookups> {
  const [categories, divisions, units, branches, suppliers] = await Promise.all([
    fetchAll<LookupRow>("categories"),
    fetchAll<LookupRow>("divisions"),
    fetchAll<LookupRow>("units"),
    fetchAll<BranchRow>("branches"),
    fetchAll<SupplierRow>("suppliers"),
  ]);

  const state = worst(categories, divisions, units, branches, suppliers);

  const bySort = <T extends { sort_order?: number; code: string }>(rows: T[]) =>
    rows.slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.code.localeCompare(b.code));

  return {
    categories: bySort(categories.rows),
    divisions: bySort(divisions.rows),
    units: bySort(units.rows),
    branches: branches.rows.slice().sort((a, b) => a.code.localeCompare(b.code)),
    suppliers: suppliers.rows.slice().sort((a, b) => a.code.localeCompare(b.code)),
    readiness: state.readiness,
    message: state.message,
  };
}

export async function getCostCenters(): Promise<DataState<CostCenterRow>> {
  const state = await fetchAll<CostCenterRow>("cost_centers");
  return { ...state, rows: state.rows.slice().sort((a, b) => a.sort_order - b.sort_order) };
}

/**
 * A product with its lookups resolved.
 *
 * Both the code and the display name are carried: the table shows names,
 * while the CSV export writes codes so the file it produces can be edited
 * and uploaded straight back through the importer.
 */
export interface ProductView extends ProductRow {
  category_code: string;
  category_name_en: string;
  category_name_th: string;
  division_code: string;
  division_name_en: string;
  division_name_th: string;
  unit_code: string;
  supplier_code: string;
  supplier_name: string;
}

export async function getProducts(): Promise<DataState<ProductView> & { lookups: CatalogLookups }> {
  const [products, lookups] = await Promise.all([fetchAll<ProductRow>("products"), getLookups()]);

  const cat = new Map(lookups.categories.map((c) => [c.id, c]));
  const div = new Map(lookups.divisions.map((d) => [d.id, d]));
  const unit = new Map(lookups.units.map((u) => [u.id, u]));
  const sup = new Map(lookups.suppliers.map((s) => [s.id, s]));

  const rows: ProductView[] = products.rows
    .slice()
    .sort((a, b) => a.sku.localeCompare(b.sku))
    .map((p) => ({
      ...p,
      category_code: cat.get(p.category_id ?? "")?.code ?? "",
      category_name_en: cat.get(p.category_id ?? "")?.name_en ?? "",
      category_name_th: cat.get(p.category_id ?? "")?.name_th ?? "",
      division_code: div.get(p.division_id ?? "")?.code ?? "",
      division_name_en: div.get(p.division_id ?? "")?.name_en ?? "",
      division_name_th: div.get(p.division_id ?? "")?.name_th ?? "",
      unit_code: unit.get(p.unit_id ?? "")?.code ?? "",
      supplier_code: sup.get(p.supplier_id ?? "")?.code ?? "",
      supplier_name: sup.get(p.supplier_id ?? "")?.name ?? "",
    }));

  return { rows, readiness: products.readiness, message: products.message, lookups };
}
