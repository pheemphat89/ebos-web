"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteSupplierAction } from "../actions/supplier.actions";

export function DeleteSupplierButton({ supplierId, supplierName }: { supplierId: string; supplierName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      className="border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger-subtle)]"
      onClick={() => {
        if (window.confirm(`Delete "${supplierName}"?`)) {
          startTransition(() => deleteSupplierAction(supplierId));
        }
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
