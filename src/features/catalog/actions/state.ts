/**
 * Form state shapes for the catalogue actions.
 *
 * These live in their own module because catalog.actions.ts carries the
 * "use server" directive, and every VALUE exported from such a module has
 * to be an async function — Next.js turns each export into a callable
 * server endpoint, and there is no endpoint that a plain object could be.
 * `export const idleState = ...` there is a build error, not a style
 * preference.
 *
 * Interfaces would survive (types are erased before that check runs), but
 * splitting them out too keeps the initial value and its type together,
 * which is the pair every `useActionState` call needs.
 */

export interface ActionState {
  ok: boolean;
  error: string | null;
  /** Set on success so the form can confirm what it created. */
  created: string | null;
}

export const idleState: ActionState = { ok: false, error: null, created: null };

export interface ImportState {
  ok: boolean;
  inserted: number;
  errors: string[];
}

export const idleImport: ImportState = { ok: false, inserted: 0, errors: [] };
