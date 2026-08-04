"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OrderLineItemsEditor } from "@/components/order-line-items-editor";
import { createPurchaseOrderAction, type PurchaseOrderFormState } from "../actions/purchasing.actions";

interface PurchaseOrderFormProps {
  suppliers: { id: string; name: string }[];
  products: { id: string; sku: string; name: string }[];
}

const initialState: PurchaseOrderFormState = { error: null };

const selectClass =
  "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]";

export function PurchaseOrderForm({ suppliers, products }: PurchaseOrderFormProps) {
  const [state, formAction] = useActionState(createPurchaseOrderAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="grid max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="supplier_id" className="text-xs font-semibold text-[var(--color-ink)]">
            Supplier
          </label>
          <select id="supplier_id" name="supplier_id" required className={selectClass} defaultValue="">
            <option value="" disabled>
              Choose a supplier…
            </option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order_date" className="text-xs font-semibold text-[var(--color-ink)]">
            Order date
          </label>
          <Input id="order_date" name="order_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
        </div>
      </div>

      <OrderLineItemsEditor products={products} unitAmountLabel="Unit cost (฿)" fieldName="lines" />

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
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
      {pending ? "Creating…" : "Create purchase order"}
    </Button>
  );
}
