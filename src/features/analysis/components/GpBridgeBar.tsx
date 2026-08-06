import { formatNumber, formatTHB } from "@/lib/format";
import type { GpBridge } from "../types/analysis-behaviour";
import type { Lang } from "@/lib/i18n";

/**
 * The three reasons gross profit moved, drawn to scale against each other.
 *
 * A waterfall would be the textbook shape, but it needs width to be legible
 * and this has to work on a phone. Three signed bars off a shared centre
 * line carry the same information -- which effect dominated, and which way
 * each one pushed -- in a quarter of the space.
 */
export function GpBridgeBar({ bridge, lang }: { bridge: GpBridge; lang: Lang }) {
  const th = lang === "th";

  const parts = [
    {
      key: "volume",
      value: bridge.volume,
      label: th ? "ปริมาณ" : "Volume",
      note: th
        ? `${formatNumber(bridge.priorUnits)} → ${formatNumber(bridge.currentUnits)} หน่วย`
        : `${formatNumber(bridge.priorUnits)} → ${formatNumber(bridge.currentUnits)} units`,
    },
    {
      key: "price",
      value: bridge.price,
      label: th ? "ราคาที่ขายได้" : "Realised price",
      note: `${formatTHB(bridge.priorPricePerUnit)} → ${formatTHB(bridge.currentPricePerUnit)}`,
    },
    {
      key: "cost",
      value: bridge.cost,
      label: th ? "ต้นทุนต่อหน่วย" : "Unit cost",
      note: `${formatTHB(bridge.priorCostPerUnit)} → ${formatTHB(bridge.currentCostPerUnit)}`,
    },
  ];

  // Scaled against the largest single effect, not against the net change:
  // effects routinely cancel out, and a net near zero would blow the scale
  // up on two large forces that happen to oppose each other.
  const widest = Math.max(...parts.map((p) => Math.abs(p.value)), 1);

  return (
    <div className="px-5 pb-5">
      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--color-border)] pb-3">
        <span className="text-xs text-[var(--color-ink-muted)]">
          {th ? "กำไรขั้นต้น ช่วงก่อน → ช่วงนี้" : "Gross profit, prior → this period"}
        </span>
        <span className="tabular text-xs font-medium text-[var(--color-ink)]">
          {formatTHB(bridge.priorGp)} → {formatTHB(bridge.currentGp)}
        </span>
      </div>

      <ul className="mt-3 flex flex-col gap-3">
        {parts.map((part) => {
          const positive = part.value >= 0;
          const width = (Math.abs(part.value) / widest) * 50;
          return (
            <li key={part.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-[var(--color-ink)]">{part.label}</span>
                <span
                  className="tabular text-xs font-semibold"
                  style={{ color: positive ? "var(--color-success)" : "var(--color-danger)" }}
                >
                  {positive ? "+" : "−"}
                  {formatTHB(Math.abs(part.value))}
                </span>
              </div>

              {/* Centre line at 50%: gains run right, losses run left. */}
              <div className="relative mt-1 h-2.5 rounded-sm bg-[var(--color-surface-muted)]">
                <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--color-border-strong)]" />
                <span
                  className="absolute inset-y-0 rounded-sm"
                  style={{
                    width: `${width}%`,
                    left: positive ? "50%" : `${50 - width}%`,
                    backgroundColor: positive ? "var(--color-success)" : "var(--color-danger)",
                  }}
                />
              </div>

              <p className="mt-0.5 text-[10px] text-[var(--color-ink-subtle)]">{part.note}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] pt-3">
        <span className="text-xs font-semibold text-[var(--color-ink)]">
          {th ? "รวมการเปลี่ยนแปลง" : "Total change"}
        </span>
        <span
          className="tabular text-sm font-semibold"
          style={{ color: bridge.change >= 0 ? "var(--color-success)" : "var(--color-danger)" }}
        >
          {bridge.change >= 0 ? "+" : "−"}
          {formatTHB(Math.abs(bridge.change))}
        </span>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-ink-subtle)]">
        {th
          ? "สามส่วนรวมกลับได้เท่ากับการเปลี่ยนแปลงพอดี เป็นผลทางคณิตศาสตร์ ไม่ใช่การประมาณ · สัดส่วนสินค้าที่เปลี่ยนไปจะไปแฝงอยู่ในส่วน “ราคา” และ “ต้นทุน” เพราะทั้งสองเป็นค่าเฉลี่ยของช่วงเวลา"
          : "The three add back to the change exactly — that is arithmetic, not a tolerance. A shift in product mix hides inside the price and cost effects, because both are period averages."}
      </p>
    </div>
  );
}
