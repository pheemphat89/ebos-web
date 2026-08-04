"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  createSupplierAction,
  updateSupplierAction,
  type SupplierFormState,
} from "../actions/supplier.actions";

interface SupplierFormProps {
  supplier?: {
    id: string;
    code: string | null;
    name: string;
    contact_name: string | null;
    email: string | null;
    phone: string | null;
    register_date: string;
    status: "active" | "archived";
  };
}

const initialState: SupplierFormState = { error: null };

export function SupplierForm({ supplier }: SupplierFormProps) {
  const action = supplier ? updateSupplierAction.bind(null, supplier.id) : createSupplierAction;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Supplier code *" htmlFor="code">
          <Input id="code" name="code" defaultValue={supplier?.code ?? ""} placeholder="e.g. SUP-001" required />
        </Field>
        <Field label="Name *" htmlFor="name">
          <Input id="name" name="name" defaultValue={supplier?.name} placeholder="Supplier name" required />
        </Field>
      </div>

      <Field label="Contact person" htmlFor="contact_name">
        <Input id="contact_name" name="contact_name" defaultValue={supplier?.contact_name ?? ""} placeholder="Optional" />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" defaultValue={supplier?.email ?? ""} placeholder="Optional" />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={supplier?.phone ?? ""} placeholder="Optional" />
        </Field>
      </div>

      <Field label="Register date *" htmlFor="register_date">
        <Input
          id="register_date"
          name="register_date"
          type="date"
          defaultValue={supplier?.register_date ?? new Date().toISOString().slice(0, 10)}
          required
          className="max-w-[12rem]"
        />
      </Field>

      <Field label="Status" htmlFor="status">
        <select
          id="status"
          name="status"
          defaultValue={supplier?.status ?? "active"}
          className="flex h-10 w-full max-w-[12rem] rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]"
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </Field>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      <SubmitButton isEdit={Boolean(supplier)} />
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
      {pending ? "Saving…" : isEdit ? "Save changes" : "Create supplier"}
    </Button>
  );
}
