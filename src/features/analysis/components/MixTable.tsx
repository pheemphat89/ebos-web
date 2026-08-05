import { formatNumber, formatPercent, formatTHB } from "@/lib/format";
import type { MixRow } from "../types/analysis-math";
import type { Lang } from "@/lib/i18n";

/**
 * One breakdown of the period — by channel, category, product or customer.
 *
 * Every breakdown on this screen is the same five columns computed the same
 * way, so they share a component. Four near-identical tables would drift
 * apart one copy-paste at a time, and the first thing to go would be the
 * margin denominator.
 *
 * The share bar sits behind the label rather than in a column of its own:
 * it is context for the row, not a number anybody reads off.
 */
export function MixTable({
  rows,
  lang,
  emptyText,
  unitsHeader,
  limit,
}: {
  rows: MixRow[];
  lang: Lang;
  emptyText: string;
  unitsHeader?: string;
  limit?: number;
}) {
  const th = lang === "th";
  const shown = limit ? rows.slice(0, limit) : rows;

  if (shown.length === 0) {
    return <p className="px-5 py-8 text-center text-xs text-[var(--color-ink-muted)]">{emptyText}</p>;
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[var(--color-ink-muted)]">
            <th className="px-4 py-2 text-left font-medium">{th ? "รายการ" : "Name"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "รายได้" : "Revenue"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "กำไรขั้นต้น" : "Gross profit"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "อัตรากำไร" : "Margin"}</th>
            <th className="px-4 py-2 text-right font-medium">
              {unitsHeader ?? (th ? "จำนวน" : "Units")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {shown.map((row) => (
            <tr key={row.key}>
              <td className="relative px-4 py-2">
                {/* Share of the period, drawn under the label. Width is a
                    percentage of the cell so it needs no measurement. */}
                <span
                  aria-hidden
                  className="absolute inset-y-1 left-0 rounded-r-sm bg-[var(--color-accent-subtle)]"
                  style={{ width: `${Math.min(100, Math.max(0, row.share * 100))}%` }}
                />
                <span className="relative flex flex-col">
                  <span className="font-medium text-[var(--color-ink)]">{row.label}</span>
                  <span className="text-[10px] text-[var(--color-ink-subtle)]">
                    {row.sublabel ? `${row.sublabel} · ` : ""}
                    {formatPercent(row.share)} {th ? "ของรายได้สินค้า" : "of goods revenue"}
                  </span>
                </span>
              </td>
              <td className="tabular px-3 py-2 text-right text-[var(--color-ink)]">
                {formatTHB(row.revenueExVat)}
              </td>
              <td
                className="tabular px-3 py-2 text-right"
                style={{ color: row.grossProfit < 0 ? "var(--color-danger)" : "var(--color-ink)" }}
              >
                {formatTHB(row.grossProfit)}
              </td>
              <td
                className="tabular px-3 py-2 text-right"
                style={{
                  color:
                    row.grossMargin === undefined
                      ? "var(--color-ink-subtle)"
                      : row.grossMargin < 0
                        ? "var(--color-danger)"
                        : "var(--color-ink-muted)",
                }}
              >
                {/* An em dash, not 0%: a row with no revenue has no margin,
                    and zero would read as "sold at exactly cost". */}
                {row.grossMargin === undefined ? "—" : formatPercent(row.grossMargin)}
              </td>
              <td className="tabular px-4 py-2 text-right text-[var(--color-ink-muted)]">
                {formatNumber(row.units)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
