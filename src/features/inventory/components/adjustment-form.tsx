"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { adjustStockAction, type AdjustmentFormState } from "../actions/inventory.actions";

const initialState: AdjustmentFormState = { error: null, saved: false };

export function AdjustmentForm({ productId }: { productId: string }) {
  const action = adjustStockAction.bind(null, productId);
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="quantity_delta" className="text-xs font-semibold text-[var(--color-ink)]">
            Quantity change
          </label>
          <Input id="quantity_delta" name="quantity_delta" type="number" step="0.01" placeholder="+10 or -5" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="note" className="text-xs font-semibold text-[var(--color-ink)]">
            Reason
          </label>
          <Input id="note" name="note" placeholder="e.g. Stock count correction" required />
        </div>
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-success-subtle)] px-3 py-2 text-xs text-[var(--color-success)]">
          Adjustment recorded.
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="brand" disabled={pending} className="self-start">
      {pending ? "Saving…" : "Record adjustment"}
    </Button>
  );
}
