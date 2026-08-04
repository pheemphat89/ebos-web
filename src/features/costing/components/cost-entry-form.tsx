"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { addCostEntryAction, type CostEntryFormState } from "../actions/costing.actions";

interface CostEntryFormProps {
  products: { id: string; sku: string; name: string }[];
  suppliers: { id: string; name: string }[];
}

const initialState: CostEntryFormState = { error: null, saved: false };

const selectClass =
  "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]";

export function CostEntryForm({ products, suppliers }: CostEntryFormProps) {
  const [state, formAction] = useActionState(addCostEntryAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Product" htmlFor="product_id">
          <select id="product_id" name="product_id" required className={selectClass} defaultValue="">
            <option value="" disabled>
              Choose a product…
            </option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Supplier (optional)" htmlFor="supplier_id">
          <select id="supplier_id" name="supplier_id" className={selectClass} defaultValue="">
            <option value="">No supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Field label="Purchase (฿)" htmlFor="purchase_cost">
          <Input id="purchase_cost" name="purchase_cost" type="number" step="0.01" min="0" placeholder="0.00" required />
        </Field>
        <Field label="Freight (฿)" htmlFor="freight_cost">
          <Input id="freight_cost" name="freight_cost" type="number" step="0.01" min="0" placeholder="0.00" />
        </Field>
        <Field label="Duty (฿)" htmlFor="duty_cost">
          <Input id="duty_cost" name="duty_cost" type="number" step="0.01" min="0" placeholder="0.00" />
        </Field>
        <Field label="Handling (฿)" htmlFor="handling_cost">
          <Input id="handling_cost" name="handling_cost" type="number" step="0.01" min="0" placeholder="0.00" />
        </Field>
        <Field label="Overhead (฿)" htmlFor="overhead_cost">
          <Input id="overhead_cost" name="overhead_cost" type="number" step="0.01" min="0" placeholder="0.00" />
        </Field>
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-success-subtle)] px-3 py-2 text-xs text-[var(--color-success)]">
          Cost entry saved — the table below reflects the latest snapshot.
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-semibold text-[var(--color-ink)]">
        {label}
      </label>
      {children}
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="brand" disabled={pending} className="self-start">
      {pending ? "Saving…" : "Add cost entry"}
    </Button>
  );
}
