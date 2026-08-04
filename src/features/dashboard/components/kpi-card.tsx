import { ArrowUp, ArrowDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface KpiCardProps {
  label: string;
  value: string;
  delta?: { direction: "up" | "down"; text: string };
}

/**
 * Fully generic — takes formatted strings, not raw numbers, so this
 * component has zero knowledge of currency formatting, locale, or the
 * business logic behind any given metric. That logic belongs in the
 * service layer that produces the view model, not in the component tree.
 */
export function KpiCard({ label, value, delta }: KpiCardProps) {
  return (
    <Card className="p-4">
      <div className="text-xs text-[var(--color-ink-muted)]">{label}</div>
      <div className="mt-2 font-[var(--font-mono)] text-lg font-medium text-[var(--color-ink)]">
        {value}
      </div>
      {delta && (
        <div
          className={cn(
            "mt-1 flex items-center gap-1 text-xs font-medium",
            delta.direction === "up" ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"
          )}
        >
          {delta.direction === "up" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
          {delta.text}
        </div>
      )}
    </Card>
  );
}
