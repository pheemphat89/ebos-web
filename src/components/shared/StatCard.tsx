import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "./Card";
import { cn } from "@/lib/utils";

/**
 * KPI tile used across Dashboard and the analytics screens.
 *
 * `delta` is a ratio (0.186 = +18.6%). It is optional and rendered only
 * when a real comparison exists — a KPI with no prior period shows no
 * delta rather than "0%", which would read as "flat" when the truth is
 * "unknown".
 *
 * `invertDelta` is for metrics where down is good (cost, returns, days
 * to collect), so the colour reflects whether the movement is favourable
 * rather than merely positive.
 */
export function StatCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  invertDelta = false,
}: {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  icon?: LucideIcon;
  invertDelta?: boolean;
}) {
  const hasDelta = delta !== undefined && Number.isFinite(delta);
  const rising = hasDelta && delta > 0;
  const favourable = invertDelta ? !rising : rising;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--color-ink-muted)]">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-[var(--color-ink-subtle)]" />}
      </div>

      <div className="tabular mt-2 text-xl font-semibold text-[var(--color-ink)]">{value}</div>

      {hasDelta && delta !== 0 && (
        <div
          className={cn(
            "mt-1.5 flex items-center gap-1 text-xs font-medium",
            favourable ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"
          )}
        >
          {rising ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          <span className="tabular">{Math.abs(delta * 100).toFixed(1)}%</span>
          {deltaLabel && (
            <span className="font-normal text-[var(--color-ink-subtle)]">{deltaLabel}</span>
          )}
        </div>
      )}
    </Card>
  );
}
