import { formatPercent } from "@/lib/format";

/**
 * One figure, with what it is measured against.
 *
 * `compare` is optional and only ever set where a like-for-like exists:
 * a closed month against the previous closed month. A partial month has
 * no honest comparator, so it gets none rather than a change figure that
 * is really just the calendar.
 */
export function StatCard({
  label,
  value,
  sub,
  compare,
  higherIsBetter = true,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  compare?: { previous: number; current: number } | null;
  higherIsBetter?: boolean;
  tone?: string;
}) {
  const change =
    compare && compare.previous !== 0 ? (compare.current - compare.previous) / Math.abs(compare.previous) : null;

  const good = change === null ? false : higherIsBetter ? change >= 0 : change <= 0;

  return (
    <div
      className="rounded-xl border px-4 py-3"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-semibold" style={{ color: tone ?? "var(--foreground)" }}>
        {value}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 mt-0.5">
        {change !== null && (
          <span className="text-xs font-semibold" style={{ color: good ? "#059669" : "#dc2626" }}>
            {change >= 0 ? "+" : ""}
            {formatPercent(change)}
          </span>
        )}
        {sub && (
          <span className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}
