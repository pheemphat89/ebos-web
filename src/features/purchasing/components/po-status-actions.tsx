"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markOrderedAction, cancelPurchaseOrderAction, receivePurchaseOrderAction } from "../actions/purchasing.actions";

export function PoStatusActions({ id, status }: { id: string; status: "draft" | "ordered" | "received" | "cancelled" }) {
  const [pending, startTransition] = useTransition();

  if (status === "received" || status === "cancelled") return null;

  return (
    <div className="flex gap-2">
      {status === "draft" && (
        <Button type="button" variant="brand" disabled={pending} onClick={() => startTransition(() => markOrderedAction(id))}>
          Mark as ordered
        </Button>
      )}
      {status === "ordered" && (
        <Button
          type="button"
          variant="brand"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Receiving adds this PO's quantities to stock and records a cost entry for each product. Continue?")) {
              startTransition(() => receivePurchaseOrderAction(id));
            }
          }}
        >
          Receive order
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        className="border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger-subtle)]"
        onClick={() => {
          if (window.confirm("Cancel this purchase order?")) {
            startTransition(() => cancelPurchaseOrderAction(id));
          }
        }}
      >
        {pending ? "Working…" : "Cancel"}
      </Button>
    </div>
  );
}
