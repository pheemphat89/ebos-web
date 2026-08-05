/**
 * Form state for the sales actions.
 *
 * Separate module because sales.actions.ts is a "use server" file, where
 * every exported VALUE must be an async function — Next.js compiles each
 * export into a callable endpoint, and a plain object cannot be one.
 */

export interface SalesActionState {
  ok: boolean;
  error: string | null;
  /** Order number of the saved order, so the form can confirm it. */
  created: string | null;
}

export const idleSalesState: SalesActionState = { ok: false, error: null, created: null };

export interface SalesImportState {
  ok: boolean;
  orders: number;
  lines: number;
  errors: string[];
}

export const idleSalesImport: SalesImportState = { ok: false, orders: 0, lines: 0, errors: [] };
