/**
 * Form state for the CRM actions. Kept apart from crm.actions.ts because
 * that file carries "use server", and every value it exports becomes a
 * callable endpoint — a plain object export there is a build error, not a
 * style choice. See catalog/actions/state.ts for the same split.
 */

export interface CustomerActionState {
  ok: boolean;
  error: string | null;
  /** Set on success so the form can confirm what it created. */
  created: string | null;
}

export const idleCustomerState: CustomerActionState = { ok: false, error: null, created: null };
