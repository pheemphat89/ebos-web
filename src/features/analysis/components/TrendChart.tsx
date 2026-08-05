import { formatTHB } from "@/lib/format";
import type { TrendPoint } from "../types/analysis-math";
import type { Lang } from "@/lib/i18n";

/**
 * Revenue per bucket, with the profitable part of each bar filled in.
 *
 * Hand-drawn SVG rather than a charting library: this is one chart with one
 * shape, and a dependency that ships a layout engine and its own theming to
 * draw twenty rectangles is a poor trade. It also renders on the server,
 * so the chart is in the HTML rather than appearing a beat after the page.
 *
 * The bar is total revenue and the darker portion is gross profit, so
 * height reads as volume and fill reads as quality. A month that grew by
 * discounting shows a tall bar with a thin fill, which is the thing a
 * revenue-only chart hides.
 */
export function TrendChart({
  points,
  lang,
}: {
  points: TrendPoint[];
  lang: Lang;
}) {
  const th = lang === "th";

  // Loss-making buckets have to fit under the axis, so the scale is taken
  // from the extremes rather than from revenue alone.
  const top = Math.max(0, ...points.map((p) => p.revenueExVat));
  const bottom = Math.min(0, ...points.map((p) => p.grossProfit));
  const span = top - bottom;

  if (points.length === 0 || span === 0) {
    return (
      <p className="px-5 py-10 text-center text-xs text-[var(--color-ink-muted)]">
        {th ? "ไม่มียอดขายในช่วงนี้" : "No sales in this period."}
      </p>
    );
  }

  const W = 1000;
  const H = 240;
  const padLeft = 8;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 26;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;

  const y = (value: number) => padTop + ((top - value) / span) * plotH;
  const zeroY = y(0);

  const slot = plotW / points.length;
  const barW = Math.max(2, Math.min(46, slot * 0.68));

  // Enough labels to orient, never enough to collide. One every nth bucket,
  // where n is chosen so at most a dozen are drawn.
  const labelEvery = Math.ceil(points.length / 12);

  return (
    <figure className="px-2 pb-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={th ? "แนวโน้มรายได้และกำไรขั้นต้น" : "Revenue and gross profit trend"}
        className="h-[240px] w-full"
      >
        <line
          x1={padLeft}
          x2={W - padRight}
          y1={zeroY}
          y2={zeroY}
          stroke="var(--color-border-strong)"
          strokeWidth="1"
        />

        {points.map((point, i) => {
          const x = padLeft + i * slot + (slot - barW) / 2;
          const revTop = y(Math.max(point.revenueExVat, 0));
          const revH = Math.max(0, zeroY - revTop);
          const profitable = point.grossProfit > 0;
          const gpTop = profitable ? y(point.grossProfit) : zeroY;
          const gpH = Math.abs(zeroY - y(point.grossProfit));

          return (
            <g key={point.key} opacity={point.complete ? 1 : 0.55}>
              <title>
                {`${point.label} · ${formatTHB(point.revenueExVat)} · ${
                  th ? "กำไรขั้นต้น" : "gross profit"
                } ${formatTHB(point.grossProfit)} · ${point.orders} ${th ? "ออเดอร์" : "orders"}${
                  point.complete ? "" : th ? " (ช่วงไม่เต็ม)" : " (partial period)"
                }`}
              </title>

              {/* Total revenue, as the outline of what was sold. */}
              {revH > 0 && (
                <rect x={x} y={revTop} width={barW} height={revH} rx="2" fill="var(--color-accent-subtle)" />
              )}

              {/* Gross profit: up from the axis when earned, down when lost. */}
              {gpH > 0.5 && (
                <rect
                  x={x}
                  y={gpTop}
                  width={barW}
                  height={gpH}
                  rx="2"
                  fill={profitable ? "var(--color-accent)" : "var(--color-danger)"}
                />
              )}
            </g>
          );
        })}

        {points.map((point, i) =>
          i % labelEvery === 0 ? (
            <text
              key={point.key}
              x={padLeft + i * slot + slot / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize="11"
              fill="var(--color-ink-subtle)"
            >
              {point.label}
            </text>
          ) : null
        )}
      </svg>

      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-1 text-[11px] text-[var(--color-ink-muted)]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-accent)]" />
          {th ? "กำไรขั้นต้น" : "Gross profit"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-accent-subtle)]" />
          {th ? "รายได้ (ไม่รวม VAT)" : "Revenue, ex-VAT"}
        </span>
        {points.some((p) => !p.complete) && (
          <span>{th ? "แท่งจาง = ช่วงเวลาไม่เต็มเดือน" : "Faded bars cover only part of that month"}</span>
        )}
      </figcaption>
    </figure>
  );
}
