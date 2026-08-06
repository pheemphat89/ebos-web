import { formatNumber, formatPercent, formatTHB } from "@/lib/format";
import type { BasketPair, Retention, UpsellStep } from "../types/analysis-behaviour";
import type { Lang } from "@/lib/i18n";

/**
 * Cross-sell: products that travel together more often than chance allows.
 *
 * Lift is the column that matters and it is stated plainly, because the
 * alternative -- ranking by how often two things appear together -- just
 * finds the bestseller and pairs it with everything.
 */
export function CrossSellTable({
  pairs,
  minBoth,
  lang,
}: {
  pairs: BasketPair[];
  minBoth: number;
  lang: Lang;
}) {
  const th = lang === "th";

  if (pairs.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {th
          ? `ยังไม่พบคู่สินค้าที่ซื้อร่วมกันอย่างน้อย ${minBoth} ออเดอร์ และบ่อยกว่าที่ควรจะเป็น · ส่วนใหญ่แปลว่าออเดอร์ในช่วงนี้มีสินค้าชิ้นเดียว หรือช่วงเวลาสั้นเกินไป`
          : `No pair appeared together in at least ${minBoth} orders and more often than chance. Usually that means orders in this period held a single product, or the window is too short.`}
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[var(--color-ink-muted)]">
            <th className="px-4 py-2 text-left font-medium">{th ? "ซื้อคู่กัน" : "Bought together"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "ออเดอร์" : "Orders"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "อัตราพ่วง" : "Attach"}</th>
            <th className="px-3 py-2 text-right font-medium">Lift</th>
            <th className="px-4 py-2 text-right font-medium">{th ? "โอกาส" : "Upside"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {pairs.map((pair) => (
            <tr key={`${pair.aKey}-${pair.bKey}`}>
              <td className="px-4 py-2">
                <span className="flex flex-col">
                  <span className="font-medium text-[var(--color-ink)]">
                    {pair.aLabel} <span className="text-[var(--color-ink-subtle)]">+</span> {pair.bLabel}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-subtle)]">
                    {th
                      ? `อีก ${formatNumber(pair.missed)} ออเดอร์ที่ยังไม่ได้พ่วง`
                      : `${formatNumber(pair.missed)} orders where it did not attach`}
                  </span>
                </span>
              </td>
              <td className="tabular px-3 py-2 text-right text-[var(--color-ink)]">{formatNumber(pair.both)}</td>
              <td className="tabular px-3 py-2 text-right text-[var(--color-ink-muted)]">
                {formatPercent(pair.confidence)}
              </td>
              <td className="tabular px-3 py-2 text-right font-semibold text-[var(--color-ink)]">
                {pair.lift.toFixed(2)}×
              </td>
              <td className="tabular px-4 py-2 text-right text-[var(--color-ink-muted)]">
                {formatTHB(pair.opportunity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="px-4 pb-4 pt-3 text-[10px] leading-relaxed text-[var(--color-ink-subtle)]">
        {th
          ? `Lift 1.00× คือระดับที่บังเอิญพอดี · แสดงเฉพาะคู่ที่ซื้อร่วมกันตั้งแต่ ${minBoth} ออเดอร์ขึ้นไป เพราะ lift แกว่งรุนแรงมากเมื่อจำนวนน้อย · "โอกาส" เป็นเพดานบนถ้าพ่วงได้ทุกออเดอร์ ไม่ใช่การพยากรณ์`
          : `A lift of 1.00× is exactly chance. Only pairs seen together in ${minBoth} or more orders are listed, because lift is violently unstable on small numbers. "Upside" is the ceiling if every remaining order attached, not a forecast.`}
      </p>
    </div>
  );
}

/**
 * Up-sell: the same-category product that earns more per unit than the one
 * the customer actually took.
 */
export function UpSellTable({ steps, lang }: { steps: UpsellStep[]; lang: Lang }) {
  const th = lang === "th";

  if (steps.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {th
          ? "ยังไม่พบคู่สินค้าในหมวดเดียวกันที่กำไรต่อหน่วยต่างกันพอ · ต้องมีสินค้าที่บันทึกต้นทุนแล้วอย่างน้อยสองรายการในหมวดเดียวกัน"
          : "No same-category pair showed a worthwhile gap in gross profit per unit. This needs at least two costed products sharing a category."}
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[var(--color-ink-muted)]">
            <th className="px-4 py-2 text-left font-medium">{th ? "ขายแทนได้ด้วย" : "Sell instead"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "กำไร/หน่วย +" : "Extra/unit"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "หน่วย" : "Units"}</th>
            <th className="px-3 py-2 text-right font-medium">{th ? "ลูกค้า" : "Customers"}</th>
            <th className="px-4 py-2 text-right font-medium">{th ? "โอกาส" : "Upside"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {steps.map((step) => (
            <tr key={`${step.fromKey}-${step.toKey}`}>
              <td className="px-4 py-2">
                <span className="flex flex-col">
                  <span className="font-medium text-[var(--color-ink)]">
                    {step.fromLabel} <span className="text-[var(--color-ink-subtle)]">→</span> {step.toLabel}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-subtle)]">
                    {step.categoryLabel} · {formatTHB(step.fromGpPerUnit)} → {formatTHB(step.toGpPerUnit)}
                    {th ? " ต่อหน่วย" : " per unit"}
                  </span>
                </span>
              </td>
              <td className="tabular px-3 py-2 text-right font-semibold text-[var(--color-ink)]">
                {formatTHB(step.gapPerUnit)}
              </td>
              <td className="tabular px-3 py-2 text-right text-[var(--color-ink-muted)]">
                {formatNumber(step.units)}
              </td>
              <td className="tabular px-3 py-2 text-right text-[var(--color-ink-muted)]">
                {formatNumber(step.customers)}
              </td>
              <td className="tabular px-4 py-2 text-right text-[var(--color-ink)]">{formatTHB(step.opportunity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="px-4 pb-4 pt-3 text-[10px] leading-relaxed text-[var(--color-ink-subtle)]">
        {th
          ? "เลือกตัวที่แนะนำจากกำไรต่อหน่วย ไม่ใช่จากราคา — สินค้าแพงกว่าแต่ต้นทุนสูงตามไม่ถือเป็นการขายเพิ่ม · นับเฉพาะลูกค้าที่ไม่เคยซื้อตัวที่แนะนำเลย"
          : "The step-up is chosen on gross profit per unit, not on price — a dearer product that costs proportionally more is not an upsell. Only customers who have never bought the step-up are counted."}
      </p>
    </div>
  );
}

/** Repeat behaviour, measured over the whole history rather than the window. */
export function RetentionPanel({
  retention,
  lang,
}: {
  retention: Retention;
  lang: Lang;
}) {
  const th = lang === "th";
  const totalRevenue = retention.revenueFromNew + retention.revenueFromReturning;
  const returningShare = totalRevenue > 0 ? retention.revenueFromReturning / totalRevenue : undefined;
  const maxBand = Math.max(...retention.frequency.map((f) => f.customers), 1);

  return (
    <div className="px-5 pb-5">
      <dl className="grid grid-cols-2 gap-3 border-b border-[var(--color-border)] pb-4">
        <Figure
          label={th ? "เคยซื้อซ้ำอย่างน้อย 2 ครั้ง" : "Ever ordered twice"}
          value={
            retention.everRepeatedRate === undefined ? "—" : formatPercent(retention.everRepeatedRate)
          }
        />
        <Figure
          label={th ? "ระยะห่างการซื้อ (มัธยฐาน)" : "Median gap between orders"}
          value={
            retention.medianDaysBetweenOrders === undefined
              ? "—"
              : th
                ? `${formatNumber(retention.medianDaysBetweenOrders)} วัน`
                : `${formatNumber(retention.medianDaysBetweenOrders)} days`
          }
        />
        <Figure
          label={th ? "รายได้จากลูกค้าเก่า" : "Revenue from returning"}
          value={formatTHB(retention.revenueFromReturning)}
          note={returningShare === undefined ? undefined : formatPercent(returningShare)}
        />
        <Figure
          label={th ? "รายได้จากลูกค้าใหม่" : "Revenue from new"}
          value={formatTHB(retention.revenueFromNew)}
          note={
            returningShare === undefined ? undefined : formatPercent(1 - returningShare)
          }
        />
      </dl>

      <h4 className="mt-4 text-xs font-semibold text-[var(--color-ink)]">
        {th ? "จำนวนครั้งที่ซื้อ ตลอดอายุลูกค้า" : "Lifetime order counts"}
      </h4>
      <ul className="mt-2 flex flex-col gap-1.5">
        {retention.frequency.map((band) => (
          <li key={band.band} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-[11px] text-[var(--color-ink-muted)]">{band.band}</span>
            <span className="relative h-4 flex-1 rounded-sm bg-[var(--color-surface-muted)]">
              <span
                className="absolute inset-y-0 left-0 rounded-sm bg-[var(--color-accent)]"
                style={{ width: `${(band.customers / maxBand) * 100}%` }}
              />
            </span>
            <span className="tabular w-10 shrink-0 text-right text-[11px] text-[var(--color-ink)]">
              {formatNumber(band.customers)}
            </span>
            <span className="tabular w-24 shrink-0 text-right text-[11px] text-[var(--color-ink-subtle)]">
              {formatTHB(band.revenueExVat)}
            </span>
          </li>
        ))}
      </ul>

      {retention.lapsed.length > 0 && (
        <>
          <h4 className="mt-5 text-xs font-semibold text-[var(--color-ink)]">
            {th ? "ลูกค้าประจำที่หายไปนานผิดปกติ" : "Repeat customers now overdue"}
          </h4>
          <ul className="mt-2 divide-y divide-[var(--color-border)]">
            {retention.lapsed.map((customer) => (
              <li key={customer.key} className="flex items-baseline justify-between gap-3 py-2">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-medium text-[var(--color-ink)]">{customer.label}</span>
                  <span className="text-[10px] text-[var(--color-ink-subtle)]">
                    {th
                      ? `ปกติทุก ${formatNumber(customer.typicalGapDays)} วัน · เงียบมา ${formatNumber(customer.daysSince)} วัน · ${formatNumber(customer.orders)} ออเดอร์`
                      : `usually every ${formatNumber(customer.typicalGapDays)} days · silent ${formatNumber(customer.daysSince)} days · ${formatNumber(customer.orders)} orders`}
                  </span>
                </span>
                <span className="tabular shrink-0 text-xs font-medium text-[var(--color-ink)]">
                  {formatTHB(customer.lifetimeRevenueExVat)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-ink-subtle)]">
            {th
              ? "วัดจากจังหวะการซื้อของแต่ละราย ไม่ใช่เกณฑ์วันตายตัว — คนที่ซื้อทุกสัปดาห์กับคนที่ซื้อปีละสองครั้ง ใช้เกณฑ์เดียวกันไม่ได้"
              : "Measured against each customer's own rhythm, not a flat cut-off — a weekly buyer and a twice-a-year buyer cannot share one threshold."}
          </p>
        </>
      )}
    </div>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-[10px] leading-tight text-[var(--color-ink-muted)]">{label}</dt>
      <dd className="tabular mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
        {value}
        {note && <span className="ml-1.5 text-[10px] font-normal text-[var(--color-ink-subtle)]">{note}</span>}
      </dd>
    </div>
  );
}
