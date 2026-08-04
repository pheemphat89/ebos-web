"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatTHB } from "@/lib/format";

export interface OrderLine {
  productId: string;
  quantity: string;
  unitAmount: string;
}

interface OrderLineItemsEditorProps {
  products: { id: string; sku: string; name: string; defaultUnitAmount?: number | null }[];
  unitAmountLabel: string;
  /** Name of the hidden form field carrying the JSON-serialized lines. */
  fieldName: string;
}

const selectClass =
  "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]";

/**
 * Shared by Purchasing (unit cost) and Sales (unit price ex-VAT) order
 * forms — both need the same "product + qty + amount, add/remove rows"
 * editor, just with different labels and default amounts. Lines are only
 * set at order creation in this 1st draft; editing an existing order's
 * lines isn't supported yet, only status transitions are.
 *
 * Mobile-first: below `sm` each line renders as a labeled stacked card
 * (the fixed-width grid columns below don't fit a phone screen); at `sm`
 * and up it becomes the compact single-row grid with a shared header.
 */
export function OrderLineItemsEditor({ products, unitAmountLabel, fieldName }: OrderLineItemsEditorProps) {
  const [lines, setLines] = useState<OrderLine[]>([{ productId: "", quantity: "1", unitAmount: "" }]);

  const productById = new Map(products.map((p) => [p.id, p]));

  const updateLine = (index: number, patch: Partial<OrderLine>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const handleProductChange = (index: number, productId: string) => {
    const product = productById.get(productId);
    updateLine(index, {
      productId,
      unitAmount: product?.defaultUnitAmount != null ? String(product.defaultUnitAmount) : lines[index]?.unitAmount ?? "",
    });
  };

  const addLine = () => setLines((prev) => [...prev, { productId: "", quantity: "1", unitAmount: "" }]);
  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const total = lines.reduce((sum, line) => {
    const qty = Number(line.quantity) || 0;
    const amount = Number(line.unitAmount) || 0;
    return sum + qty * amount;
  }, 0);

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={fieldName} value={JSON.stringify(lines)} />

      <div className="hidden sm:grid sm:grid-cols-[1fr_100px_140px_auto] sm:gap-2 sm:px-1 sm:text-xs sm:font-semibold sm:text-[var(--color-ink-muted)]">
        <span>Product</span>
        <span>Quantity</span>
        <span>{unitAmountLabel}</span>
        <span />
      </div>

      {lines.map((line, i) => (
        <div
          key={i}
          className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 sm:grid sm:grid-cols-[1fr_100px_140px_auto] sm:items-center sm:gap-2 sm:border-0 sm:p-0"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[var(--color-ink-muted)] sm:hidden">Product</label>
            <select
              value={line.productId}
              onChange={(e) => handleProductChange(i, e.target.value)}
              className={selectClass}
              required
            >
              <option value="" disabled>
                Choose a product…
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:contents">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--color-ink-muted)] sm:hidden">Quantity</label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={line.quantity}
                onChange={(e) => updateLine(i, { quantity: e.target.value })}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--color-ink-muted)] sm:hidden">{unitAmountLabel}</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={line.unitAmount}
                onChange={(e) => updateLine(i, { unitAmount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={lines.length === 1}
            onClick={() => removeLine(i)}
            className="text-[var(--color-danger)] disabled:text-[var(--color-ink-muted)]"
          >
            Remove
          </Button>
        </div>
      ))}

      <div className="flex items-center justify-between pt-2">
        <Button type="button" variant="outline" size="sm" onClick={addLine}>
          + Add line
        </Button>
        <span className="text-sm text-[var(--color-ink-muted)]">
          Subtotal: <span className="font-[var(--font-mono)] font-semibold text-[var(--color-ink)]">{formatTHB(total)}</span>
        </span>
      </div>
    </div>
  );
}
