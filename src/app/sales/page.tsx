import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { StatCard } from "@/features/operations/components/StatCard";
import { getSalesOverview } from "@/features/operations/services/operations.service";
import { formatNumber, formatPercent, formatTHB } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  const requested = Number(raw);
  const year =
    Number.isInteger(requested) && requested > 1999 && requested < 2101
      ? requested
      : new Date().getUTCFullYear();

  const [lang, role, view] = await Promise.all([
    getLang(),
    requireGroup("operations"),
    getSalesOverview(year),
  ]);

  const th = lang === "th";
  const monthName = view.lastClosedMonth ? tr(MONTH_KEYS[view.lastClosedMonth - 1], lang) : "";
  const peak = Math.max(...view.months.map((m) => Math.max(m.actual, m.budget)), 1);

  return (
    <AppShell
      title={tr("sales", lang)}
      subtitle={
        th
          ? `จากบันทึกการขายจริง — เดือนที่ปิดแล้วล่าสุดคือ ${monthName}`
          : `From the sales records — last closed month is ${monthName}`
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={view.readiness} message={view.message} lang={lang} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={th ? `รายได้ ${monthName} (ไม่รวม VAT)` : `${monthName} revenue (ex-VAT)`}
          value={formatTHB(view.lastClosed.revenueExVat)}
          compare={{ previous: view.previousClosed.revenueExVat, current: view.lastClosed.revenueExVat }}
          sub={th ? "เทียบเดือนก่อน" : "vs the month before"}
        />
        <StatCard
          label={th ? "จำนวนออเดอร์" : "Orders"}
          value={formatNumber(view.lastClosed.orders)}
          compare={{ previous: view.previousClosed.orders, current: view.lastClosed.orders }}
          sub={th ? "เทียบเดือนก่อน" : "vs the month before"}
        />
        <StatCard
          label={th ? "มูลค่าต่อออเดอร์" : "Average order value"}
          value={formatTHB(view.lastClosed.aov)}
          compare={{ previous: view.previousClosed.aov, current: view.lastClosed.aov }}
          sub={th ? "ไม่รวม VAT" : "ex-VAT"}
        />
        <StatCard
          label={th ? "จำนวนชิ้น" : "Units sold"}
          value={formatNumber(view.lastClosed.units)}
          compare={{ previous: view.previousClosed.units, current: view.lastClosed.units }}
          sub={th ? "ไม่นับของแถม" : "giveaways excluded"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? `สะสมทั้งปี ถึง ${view.closedThrough}` : `Year to date, to ${view.closedThrough}`}
          </div>
          <div className="mt-1 font-mono text-lg font-semibold" style={{ color: "var(--foreground)" }}>
            {formatTHB(view.yearToDate.revenueExVat)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
            {formatNumber(view.yearToDate.orders)} {th ? "ออเดอร์ ·" : "orders ·"}{" "}
            {formatNumber(view.yearToDate.units)} {th ? "ชิ้น" : "units"}
          </div>
        </div>

        {/* This month is shown but never compared: on the 5th it is 16% of
            a month, and a change figure against a whole month would be
            measuring the calendar rather than the business. */}
        {view.currentPartial && (
          <div
            className="rounded-xl border px-4 py-3"
            style={{ backgroundColor: "#fffbeb", borderColor: "#fde68a" }}
          >
            <div className="text-xs font-medium" style={{ color: "#92400e" }}>
              {th ? "เดือนนี้ (ยังไม่จบเดือน)" : "This month so far"}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold" style={{ color: "#92400e" }}>
              {formatTHB(view.currentPartial.revenueExVat)}
            </div>
            <div className="text-[11px]" style={{ color: "#92400e" }}>
              {formatNumber(view.currentPartial.orders)}{" "}
              {th ? "ออเดอร์ · ยังเทียบกับเดือนเต็มไม่ได้" : "orders · not comparable to a full month"}
            </div>
          </div>
        )}

        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ปี" : "Year"}
          </div>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {view.years.map((option) => (
              <a
                key={option}
                href={`/sales?year=${option}`}
                className="h-8 px-2.5 rounded-lg border text-xs font-medium flex items-center"
                style={
                  option === year
                    ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "#fff" }
                    : { borderColor: "var(--border)", color: "var(--foreground)" }
                }
              >
                {th ? option + 543 : option}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <h3 className="font-semibold text-sm mb-3" style={{ color: "var(--foreground)" }}>
            {th ? "รายได้รายเดือน เทียบงบประมาณ" : "Monthly revenue against budget"}
          </h3>
          <div className="space-y-2">
            {view.months.map((point) => (
              <div key={point.month}>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span style={{ color: point.state === "closed" ? "var(--foreground)" : "var(--muted-foreground)" }}>
                    {tr(MONTH_KEYS[point.month - 1], lang)}
                    {point.state === "current" && (th ? " · ยังไม่จบ" : " · partial")}
                  </span>
                  <span className="font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {point.actual > 0 ? formatTHB(point.actual) : "—"}
                    {point.budget > 0 && ` / ${formatTHB(point.budget)}`}
                  </span>
                </div>
                <div className="relative h-3 rounded" style={{ backgroundColor: "var(--muted)" }}>
                  {/* Budget as a marker, not a second bar: the question is
                      how far actual is from the line, and two bars make the
                      reader measure a gap instead of seeing it. */}
                  <div
                    className="absolute inset-y-0 left-0 rounded"
                    style={{
                      width: `${Math.min(100, (point.actual / peak) * 100)}%`,
                      backgroundColor: point.state === "closed" ? "#0284c7" : "#93c5fd",
                    }}
                  />
                  {point.budget > 0 && (
                    <div
                      className="absolute inset-y-0 w-0.5"
                      style={{ left: `${Math.min(100, (point.budget / peak) * 100)}%`, backgroundColor: "#0f172a" }}
                      title={`${th ? "งบ" : "Budget"} ${formatTHB(point.budget)}`}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] mt-3" style={{ color: "var(--muted-foreground)" }}>
            {th ? "แท่ง = ยอดจริง · เส้นดำ = งบประมาณ" : "Bar is actual, the black tick is budget."}
          </p>
        </div>

        <div className="space-y-3">
          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <h3 className="font-semibold text-sm mb-3" style={{ color: "var(--foreground)" }}>
              {th ? "ช่องทางการขาย (เดือนที่ปิดแล้ว)" : "Channels, closed months"}
            </h3>
            <div className="space-y-2.5">
              {view.channels.length === 0 && (
                <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ยังไม่มียอดขายในเดือนที่ปิดแล้ว" : "No sales in the closed months yet."}
                </p>
              )}
              {view.channels.map((channel) => (
                <div key={channel.channel}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: "var(--foreground)" }}>{channel.channel}</span>
                    <span className="font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {formatTHB(channel.revenueExVat)} · {formatPercent(channel.share)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full" style={{ backgroundColor: "var(--muted)" }}>
                    <div
                      className="h-2 rounded-full"
                      style={{ width: `${channel.share * 100}%`, backgroundColor: "#0284c7" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-xl border overflow-hidden"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <h3
              className="font-semibold text-sm px-4 py-3 border-b"
              style={{ color: "var(--foreground)", borderColor: "var(--border)" }}
            >
              {th ? "สินค้าขายดี (เดือนที่ปิดแล้ว)" : "Top products, closed months"}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ backgroundColor: "var(--muted)" }}>
                    <th className="text-left px-4 py-2 font-semibold" style={{ color: "var(--muted-foreground)" }}>
                      {th ? "สินค้า" : "Product"}
                    </th>
                    <th className="text-right px-3 py-2 font-semibold" style={{ color: "var(--muted-foreground)" }}>
                      {th ? "ชิ้น" : "Units"}
                    </th>
                    <th className="text-right px-4 py-2 font-semibold" style={{ color: "var(--muted-foreground)" }}>
                      {th ? "รายได้" : "Revenue"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.topProducts.map((product) => (
                    <tr key={product.sku} className="border-t" style={{ borderColor: "var(--border)" }}>
                      <td className="px-4 py-2" style={{ color: "var(--foreground)" }}>
                        {product.name}
                        <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                          {product.sku}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono" style={{ color: "var(--muted-foreground)" }}>
                        {formatNumber(product.units)}
                      </td>
                      <td
                        className="px-4 py-2 text-right font-mono font-semibold"
                        style={{ color: "var(--foreground)" }}
                      >
                        {formatTHB(product.revenueExVat)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ทุกตัวเลขมาจากบันทึกการขายจริง ไม่รวม VAT และไม่นับใบที่ยกเลิกหรือคืน · สูตรรายได้เหมือนรายงาน P&L ทุกประการ"
          : "Everything here comes from the sales records, ex-VAT, excluding cancelled and returned orders. Revenue uses the identical definition to the P&L report — the two cannot disagree."}
      </p>
    </AppShell>
  );
}
