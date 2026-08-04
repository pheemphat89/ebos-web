"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OrderLineItemsEditor } from "@/components/order-line-items-editor";
import { createSalesOrderAction, type SalesOrderFormState } from "../actions/sales.actions";

interface SalesOrderFormProps {
  products: { id: string; sku: string; name: string; selling_price: number | null }[];
}

const initialState: SalesOrderFormState = { error: null };

export function SalesOrderForm({ products }: SalesOrderFormProps) {
  const [state, formAction] = useActionState(createSalesOrderAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="grid max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="customer_name" className="text-xs font-semibold text-[var(--color-ink)]">
            Customer
          </label>
          <Input id="customer_name" name="customer_name" placeholder="Customer name" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order_date" className="text-xs font-semibold text-[var(--color-ink)]">
            Order date
          </label>
          <Input id="order_date" name="order_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
        </div>
      </div>

      <OrderLineItemsEditor
        products={products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, defaultUnitAmount: p.selling_price }))}
        unitAmountLabel="Unit price inc-VAT (฿)"
        fieldName="lines"
      />
      <p className="-mt-3 text-xs text-[var(--color-ink-muted)]">
        Enter the price the customer pays, VAT included — the ex-VAT revenue figure and 7% VAT are derived and shown
        after saving.
      </p>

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
      {pending ? "Creating…" : "Create sales order"}
    </Button>
  );
}
