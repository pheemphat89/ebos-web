/**
 * Form state for the purchasing actions.
 *
 * Separate module because purchasing.actions.ts is a "use server" file,
 * where every exported VALUE must be an async function — Next.js compiles
 * each export into a callable endpoint, and a plain object cannot be one.
 */

export interface PurchaseActionState {
  ok: boolean;
  error: string | null;
  /** Document number of whatever was written, so the form can confirm it. */
  created: string | null;
}

export const idlePurchase: PurchaseActionState = { ok: false, error: null, created: null };

export interface ReceiveState {
  ok: boolean;
  error: string | null;
  poNo: string | null;
  /** The status the entered quantities produced, so the result is stated. */
  receiveStatus: string | null;
  linesReceived: number;
}

export const idleReceive: ReceiveState = {
  ok: false,
  error: null,
  poNo: null,
  receiveStatus: null,
  linesReceived: 0,
};
