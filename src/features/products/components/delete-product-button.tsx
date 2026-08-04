"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteProductAction } from "../actions/product.actions";

export function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      className="border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger-subtle)]"
      onClick={() => {
        if (window.confirm(`Delete "${productName}"? This also removes its cost history.`)) {
          startTransition(() => deleteProductAction(productId));
        }
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
