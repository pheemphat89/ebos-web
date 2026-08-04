"use client";

import { useTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  confirmSalesOrderAction,
  cancelSalesOrderAction,
  fulfillSalesOrderAction,
  type FulfillState,
} from "../actions/sales.actions";

const initialFulfillState: FulfillState = { error: null };

export function SoStatusActions({ id, status }: { id: string; status: "draft" | "confirmed" | "fulfilled" | "cancelled" }) {
  const [pending, startTransition] = useTransition();
  const boundFulfill = fulfillSalesOrderAction.bind(null, id);
  const [fulfillState, fulfillAction, fulfillPending] = useActionState(boundFulfill, initialFulfillState);

  if (status === "fulfilled" || status === "cancelled") return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {status === "draft" && (
          <Button type="button" variant="brand" disabled={pending} onClick={() => startTransition(() => confirmSalesOrderAction(id))}>
            Confirm order
          </Button>
        )}
        {status === "confirmed" && (
          <form action={fulfillAction}>
            <Button type="submit" variant="brand" disabled={fulfillPending}>
              {fulfillPending ? "Fulfilling…" : "Fulfill order"}
            </Button>
          </form>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          className="border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger-subtle)]"
          onClick={() => {
            if (window.confirm("Cancel this sales order?")) {
              startTransition(() => cancelSalesOrderAction(id));
            }
          }}
        >
          Cancel
        </Button>
      </div>
      {fulfillState.error && (
        <p className="max-w-xs text-right text-xs text-[var(--color-danger)]">{fulfillState.error}</p>
      )}
    </div>
  );
}
