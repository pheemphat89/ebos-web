import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { getInventoryOverview, type StockLevel } from "@/features/operations/services/operations.service";
import { formatNumber, formatTHB } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

const LEVEL_STYLE: Record<StockLevel, { bg: string; color: string; en: string; th: string }> = {
  out: { bg: "#fee2e2", color: "#b91c1c", en: "Out of stock", th: "หมดสต็อก" },
  low: { bg: "#fef9c3", color: "#a16207", en: "Below reorder", th: "ต่ำกว่าจุดสั่งซื้อ" },
  over: { bg: "#eef2ff", color: "#4338ca", en: "Overstocked", th: "สต็อกเกิน" },
  ok: { bg: "#dcfce7", color: "#15803d", en: "In stock", th: "ปกติ" },
};

export default async function Page() {
  const [lang, role, view] = await Promise.all([
    getLang(),
    requireGroup("operations"),
    getInventoryOverview(),
  ]);

  const th = lang === "th";

  const cards = [
    { label: th ? "รายการทั้งหมด" : "Active SKUs", value: formatNumber(view.totals.skus), colour: "#0284c7" },
    { label: th ? "มูลค่าสต็อก (ทุน)" : "Stock value at cost", value: formatTHB(view.totals.valueExVat), colour: "#0f172a" },
    { label: th ? "หมดสต็อก" : "Out of stock", value: formatNumber(view.totals.out), colour: "#dc2626" },
    { label: th ? "ต่ำกว่าจุดสั่งซื้อ" : "Below reorder point", value: formatNumber(view.totals.low), colour: "#d97706" },
  ];

  return (
    <AppShell
      title={tr("inventory2", lang)}
      subtitle={
        th
          ? `คงเหลือคำนวณจากบัญชีเคลื่อนไหวสต็อกทั้งหมด ณ ${view.today}`
          : `On hand is summed from the whole stock movement ledger, as at ${view.today}`
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={view.readiness} message={view.message} lang={lang} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border px-4 py-3"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="font-mono text-lg font-semibold" style={{ color: card.colour }}>
              {card.value}
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
              {card.label}
            </div>
          </div>
        ))}
      </div>

      <div
        className="rounded-xl border overflow-hidden"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                {[
                  { label: th ? "สินค้า" : "Product", align: "left" },
                  { label: th ? "หมวด" : "Category", align: "left" },
                  { label: th ? "คงเหลือ" : "On hand", align: "right" },
                  { label: th ? "จุดสั่งซื้อ" : "Reorder", align: "right" },
                  { label: th ? "ขายเฉลี่ย/สัปดาห์" : "Avg weekly sale", align: "right" },
                  { label: th ? "อยู่ได้ (สัปดาห์)" : "Cover", align: "right" },
                  { label: th ? "มูลค่า" : "Value", align: "right" },
                  { label: th ? "สถานะ" : "Status", align: "left" },
                ].map((head) => (
                  <th
                    key={head.label}
                    className={`px-3 py-2.5 text-xs font-semibold ${head.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {head.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.lines.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                    {th ? "ยังไม่มีสินค้าที่ใช้งานอยู่" : "No active products yet."}
                  </td>
                </tr>
              )}
              {view.lines.map((line) => {
                const style = LEVEL_STYLE[line.level];
                return (
                  <tr key={line.sku} className="border-t align-top" style={{ borderColor: "var(--border)" }}>
                    <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                      <div className="font-medium">{line.name}</div>
                      <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                        {line.sku} · {line.unitCode}
                        {line.exp && ` · EXP ${line.exp}`}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {line.categoryCode}
                    </td>
                    <td
                      className="px-3 py-2.5 text-xs font-mono text-right font-semibold"
                      style={{ color: line.onHand <= 0 ? "#b91c1c" : "var(--foreground)" }}
                    >
                      {formatNumber(line.onHand)}
                      {line.incoming !== 0 && (
                        <div
                          className="font-sans font-normal text-[10px]"
                          style={{ color: "#b45309" }}
                          title={
                            th
                              ? "รับเข้าระบบแล้วแต่ลงวันที่ล่วงหน้า จึงยังไม่นับเป็นของในคลัง — ตรวจสอบวันที่รับของในใบสั่งซื้อ"
                              : "Booked in with a date in the future, so not counted as on hand yet — check the received date on the purchase order"
                          }
                        >
                          +{formatNumber(line.incoming)} {th ? "ลงวันที่ล่วงหน้า" : "future-dated"}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                      {line.reorderPoint > 0 ? formatNumber(line.reorderPoint) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                      {line.weeklySale > 0 ? formatNumber(line.weeklySale) : "—"}
                    </td>
                    <td
                      className="px-3 py-2.5 text-xs font-mono text-right"
                      style={{ color: "var(--muted-foreground)" }}
                      title={
                        line.coverWeeks !== null
                          ? undefined
                          : line.onHand <= 0
                            ? th
                              ? "ไม่มีของเหลือ จึงไม่มีจำนวนสัปดาห์ให้คำนวณ"
                              : "There is no stock, so there is no cover to measure"
                            : th
                              ? "ไม่มียอดขายใน 8 สัปดาห์ที่ผ่านมา"
                              : "No sales in the last 8 weeks, so there is nothing to divide by"
                      }
                    >
                      {line.coverWeeks !== null
                        ? line.coverWeeks.toFixed(1)
                        : line.onHand <= 0
                          ? "—"
                          : "∞"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--foreground)" }}>
                      {formatTHB(line.valueExVat)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {style[th ? "th" : "en"]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "คงเหลือคือผลรวมของบัญชีเคลื่อนไหวทั้งหมด ไม่ใช่ตัวเลขที่เก็บไว้ต่างหาก — แก้ใบรับของแล้วตัวเลขนี้เปลี่ยนตามทันที · \"สต็อกเกิน\" วัดจากจำนวนสัปดาห์ที่ขายได้ ไม่ใช่จำนวนชิ้น เพราะ 10 ชิ้นของสินค้าหนึ่งคือสองสัปดาห์ อีกสินค้าหนึ่งคือสองปี · วางแผนสั่งซื้อรายสัปดาห์ได้ที่รายงาน PSI"
          : "On hand is the sum of the whole movement ledger, never a stored quantity — correct a receipt and this number moves with it. Overstocked is judged on weeks of cover rather than units, because ten of one product is a fortnight and ten of another is two years. Week-by-week ordering lives in the PSI report."}
      </p>
    </AppShell>
  );
}
