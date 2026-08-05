/**
 * Form state for the PSI actions.
 *
 * Separate module because psi.actions.ts is a "use server" file, where
 * every exported VALUE must be an async function — Next.js compiles each
 * export into a callable endpoint, and a plain object cannot be one.
 */

/** One line of the PO Draft the grid offers after a save. */
export interface PoDraftLine {
  productId: string;
  sku: string;
  productName: string;
  unitCode: string;
  supplierId: string | null;
  supplierCode: string;
  supplierName: string;
  /** Monday of the week the goods are wanted in — the PO's expected date. */
  weekStart: string;
  quantity: number;
  unitCostExVat: number;
}

export interface PsiPlanSaveState {
  ok: boolean;
  error: string | null;
  saved: number;
  cleared: number;
  /**
   * Planned purchases that are not yet a purchase order. The grid opens
   * the PO Draft on these, which is why saving and drafting are two
   * steps: the plan is committed either way, and raising a PO is a
   * separate decision the planner confirms.
   */
  draft: PoDraftLine[];
}

export const idlePsiPlanSave: PsiPlanSaveState = {
  ok: false,
  error: null,
  saved: 0,
  cleared: 0,
  draft: [],
};

export interface PsiKpiState {
  ok: boolean;
  error: string | null;
  categoryCode: string | null;
}

export const idlePsiKpi: PsiKpiState = { ok: false, error: null, categoryCode: null };

export interface PoDraftState {
  ok: boolean;
  error: string | null;
  /** PO numbers created, so the confirmation names them. */
  created: string[];
  lines: number;
}

export const idlePoDraft: PoDraftState = { ok: false, error: null, created: [], lines: 0 };
