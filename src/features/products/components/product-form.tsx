"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "../actions/product.actions";

interface ProductFormProps {
  product?: {
    id: string;
    sku: string;
    barcode: string | null;
    name: string;
    category: string | null;
    division: string | null;
    unit: string;
    inventory_model: "FIFO" | "FEFO" | "LIFO" | "AVERAGE";
    mfd: string | null;
    exp: string | null;
    selling_price: number | null;
    launch_date: string | null;
    eol_date: string | null;
    status: "active" | "archived";
    created_at: string;
  };
}

const initialState: ProductFormState = { error: null };

const selectClass =
  "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]";

export function ProductForm({ product }: ProductFormProps) {
  const action = product ? updateProductAction.bind(null, product.id) : createProductAction;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="SKU *" htmlFor="sku">
          <Input id="sku" name="sku" defaultValue={product?.sku} placeholder="e.g. COF-001" required />
        </Field>
        <Field label="Barcode *" htmlFor="barcode">
          <Input id="barcode" name="barcode" defaultValue={product?.barcode ?? ""} placeholder="e.g. 8850001234567" required />
        </Field>
      </div>

      <Field label="Model name *" htmlFor="name">
        <Input id="name" name="name" defaultValue={product?.name} placeholder="Product model name" required />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="category">
          <Input id="category" name="category" defaultValue={product?.category ?? ""} placeholder="Optional" />
        </Field>
        <Field label="Division" htmlFor="division">
          <Input id="division" name="division" defaultValue={product?.division ?? ""} placeholder="Optional" />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Unit *" htmlFor="unit">
          <Input id="unit" name="unit" defaultValue={product?.unit ?? "pcs"} placeholder="pcs" required />
        </Field>
        <Field label="Inventory model *" htmlFor="inventory_model">
          <select id="inventory_model" name="inventory_model" defaultValue={product?.inventory_model ?? "FIFO"} className={selectClass}>
            <option value="FIFO">FIFO — first in, first out</option>
            <option value="FEFO">FEFO — first expired, first out</option>
            <option value="LIFO">LIFO — last in, first out</option>
            <option value="AVERAGE">Average cost</option>
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="MFD (manufacturing date)" htmlFor="mfd">
          <Input id="mfd" name="mfd" type="date" defaultValue={product?.mfd ?? ""} />
        </Field>
        <Field label="EXP (expiry date)" htmlFor="exp">
          <Input id="exp" name="exp" type="date" defaultValue={product?.exp ?? ""} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Selling price (฿) *" htmlFor="selling_price">
          <Input
            id="selling_price"
            name="selling_price"
            type="number"
            step="0.01"
            min="0"
            defaultValue={product?.selling_price ?? ""}
            placeholder="0.00"
            required
          />
        </Field>
        <Field label="Status *" htmlFor="status">
          <select id="status" name="status" defaultValue={product?.status ?? "active"} className={selectClass}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="End of life date" htmlFor="eol_date">
          <Input id="eol_date" name="eol_date" type="date" defaultValue={product?.eol_date ?? ""} />
        </Field>
        {product && (
          <div className="flex flex-col gap-1.5 text-xs text-[var(--color-ink-muted)]">
            <span className="font-semibold text-[var(--color-ink)]">Auto dates</span>
            <span>Registered: {product.created_at.slice(0, 10)}</span>
            <span>Launched: {product.launch_date ?? "— (sets on first active status)"}</span>
          </div>
        )}
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      <SubmitButton isEdit={Boolean(product)} />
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

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="brand" disabled={pending} className="self-start">
      {pending ? "Saving…" : isEdit ? "Save changes" : "Create product"}
    </Button>
  );
}
