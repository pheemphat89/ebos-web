/**
 * Form state for the AR/AP actions.
 *
 * Separate module because ledger.actions.ts is a "use server" file, where
 * every exported VALUE must be an async function — Next.js compiles each
 * export into a callable endpoint, and a plain object cannot be one.
 */

export interface PaymentState {
  ok: boolean;
  error: string | null;
  docNo: string | null;
  /** What the entry became after the payment: paid, partial, overdue… */
  status: string | null;
  outstanding: number;
}

export const idlePayment: PaymentState = {
  ok: false,
  error: null,
  docNo: null,
  status: null,
  outstanding: 0,
};

export interface GenerateState {
  ok: boolean;
  error: string | null;
  receivables: number;
  payables: number;
}

export const idleGenerate: GenerateState = {
  ok: false,
  error: null,
  receivables: 0,
  payables: 0,
};
