/**
 * Form state for the P&L action.
 *
 * Separate module because pnl.actions.ts is a "use server" file, where
 * every exported VALUE must be an async function — Next.js compiles each
 * export into a callable endpoint, and a plain object cannot be one.
 */

export interface PnlSaveState {
  ok: boolean;
  error: string | null;
  /** Cells written. */
  saved: number;
  /** Cells keyed back to zero, and therefore removed. */
  cleared: number;
}

export const idlePnlSave: PnlSaveState = { ok: false, error: null, saved: 0, cleared: 0 };
