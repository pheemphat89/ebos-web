import { BadgePercent, Coins, LineChart, Percent, Repeat, ShoppingCart } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/shared/Card";
import { DataNotice } from "@/components/shared/DataNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
import {
  CrossSellTable,
  RetentionPanel,
  UpSellTable,
} from "@/features/analysis/components/BehaviourTables";
import { FindingList } from "@/features/analysis/components/FindingList";
import { GpBridgeBar } from "@/features/analysis/components/GpBridgeBar";
import { MixTable } from "@/features/analysis/components/MixTable";
import { PeriodPicker } from "@/features/analysis/components/PeriodPicker";
import { TrendChart } from "@/features/analysis/components/TrendChart";
import { getAnalysisReport } from "@/features/analysis/services/analysis.service";
import { deltaOf } from "@/features/analysis/types/analysis-math";
import { formatNumber, formatPercent, formatTHB } from "@/lib/format";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" ? single : undefined;
}

/** YYYY-MM-DD only. Anything else is a typed URL, not a date. */
function isoOrUndefined(value: string | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function formatRange(from: string, to: string, lang: Lang): string {
  const fmt = new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${fmt.format(new Date(`${from}T00:00:00Z`))} – ${fmt.format(new Date(`${to}T00:00:00Z`))}`;
}

export default async function AnalysisPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const lang = await getLang();

  const [role, report] = await Promise.all([
    requireGroup("overview"),
    getAnalysisReport(
      { from: isoOrUndefined(one(params, "from")), to: isoOrUndefined(one(params, "to")) },
      lang
    ),
  ]);

  const th = lang === "th";
  const { current, prior } = report;
  const comparable = prior.orders > 0;

  return (
    <AppShell
      title={tr("analysis", lang)}
      subtitle={
        th
          ? "รายได้มาจากไหน กำไรอยู่ที่สินค้าตัวใด และอะไรเปลี่ยนไปจากช่วงก่อน"
          : "Where the revenue came from, which products carry the margin, and what moved since last period"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={report.readiness} message={report.message} lang={lang} />

      <PeriodPicker from={report.period.from} to={report.period.to} lang={lang} />

      <p className="text-xs text-[var(--color-ink-muted)]">
        {formatRange(report.period.from, report.period.to, lang)} · {report.period.days}{" "}
        {th ? "วัน" : report.period.days === 1 ? "day" : "days"}
        {" · "}
        {comparable
          ? `${th ? "เทียบกับ" : "compared with"} ${formatRange(report.previous.from, report.previous.to, lang)}`
          : th
            ? "ไม่มีข้อมูลช่วงก่อนหน้าให้เทียบ"
            : "no prior period to compare against"}
      </p>

      {current.orders === 0 ? (
        <EmptyState
          icon={LineChart}
          title={th ? "ไม่มียอดขายในช่วงนี้" : "No sales in this period"}
          reason={
            th
              ? "ยังไม่มีคำสั่งซื้อที่นับเป็นรายได้ระหว่างวันที่ที่เลือก ลองขยายช่วงเวลา หรือบันทึกการขายเพิ่มในเมนูบันทึกข้อมูล — ตัวเลขทั้งหมดที่นี่อ่านจากคำสั่งซื้อจริง ไม่มีการสร้างตัวอย่างขึ้นมา"
              : "No order in the selected dates counts as revenue. Widen the period, or record sales under Execution — every figure here reads from real orders and none of it is sampled."
          }
        />
      ) : (
        <>
          {/* ---- What this period is telling you ---------------------- */}
          {/* Above the tiles on purpose: the tiles are the evidence, this
              is the part somebody can act on before the meeting starts. */}
          <Card>
            <CardHeader>
              <CardTitle>{th ? "สิ่งที่ตัวเลขกำลังบอก" : "What the numbers are saying"}</CardTitle>
              <CardDescription>
                {th
                  ? "เรียงตามจำนวนเงินที่เกี่ยวข้อง ทุกข้อคำนวณจากตัวเลขในหน้านี้ และแสดงหลักฐานกำกับให้ตรวจย้อนได้"
                  : "Ranked by the baht at stake. Every line is worked out from the figures on this page and carries its own evidence, so it can be checked rather than believed"}
              </CardDescription>
            </CardHeader>
            <FindingList findings={report.findings} lang={lang} />
          </Card>

          {/* ---- Headline -------------------------------------------- */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard
              label={th ? "รายได้ (ไม่รวม VAT)" : "Revenue, ex-VAT"}
              value={formatTHB(current.revenueExVat)}
              delta={comparable ? deltaOf(current.revenueExVat, prior.revenueExVat) : undefined}
              deltaLabel={th ? "เทียบช่วงก่อน" : "vs prior period"}
              icon={Coins}
            />
            <StatCard
              label={th ? "กำไรขั้นต้น" : "Gross profit"}
              value={formatTHB(current.grossProfit)}
              delta={comparable ? deltaOf(current.grossProfit, prior.grossProfit) : undefined}
              deltaLabel={th ? "เทียบช่วงก่อน" : "vs prior period"}
              icon={LineChart}
            />
            <StatCard
              label={th ? "อัตรากำไรขั้นต้น" : "Gross margin"}
              value={current.grossMargin === undefined ? "—" : formatPercent(current.grossMargin)}
              // Margin is already a ratio, so the movement is the difference
              // in percentage points, not a percentage of a percentage.
              delta={
                comparable && current.grossMargin !== undefined && prior.grossMargin !== undefined
                  ? current.grossMargin - prior.grossMargin
                  : undefined
              }
              deltaLabel={th ? "จุด เทียบช่วงก่อน" : "pts vs prior"}
              icon={Percent}
            />
            <StatCard
              label={th ? "จำนวนออเดอร์" : "Orders"}
              value={formatNumber(current.orders)}
              delta={comparable ? deltaOf(current.orders, prior.orders) : undefined}
              deltaLabel={th ? "เทียบช่วงก่อน" : "vs prior period"}
              icon={ShoppingCart}
            />
            <StatCard
              label={th ? "มูลค่าเฉลี่ยต่อออเดอร์" : "Average order value"}
              value={current.aov === undefined ? "—" : formatTHB(current.aov)}
              delta={
                comparable && current.aov !== undefined && prior.aov !== undefined
                  ? deltaOf(current.aov, prior.aov)
                  : undefined
              }
              deltaLabel={th ? "เทียบช่วงก่อน" : "vs prior period"}
              icon={Coins}
            />
            <StatCard
              label={th ? "สัดส่วนลูกค้าเก่า" : "Repeat rate"}
              value={report.repeatRate === undefined ? "—" : formatPercent(report.repeatRate)}
              icon={Repeat}
            />
          </div>

          {/* ---- Trend ------------------------------------------------ */}
          <Card>
            <CardHeader>
              <CardTitle>{th ? "แนวโน้มรายได้และกำไร" : "Revenue and profit over time"}</CardTitle>
              <CardDescription>
                {report.granularity === "day"
                  ? th
                    ? "รายวัน · ความสูงคือรายได้ ส่วนที่ทึบคือกำไรขั้นต้น"
                    : "By day · bar height is revenue, the solid part is gross profit"
                  : th
                    ? "รายเดือน · ความสูงคือรายได้ ส่วนที่ทึบคือกำไรขั้นต้น"
                    : "By month · bar height is revenue, the solid part is gross profit"}
              </CardDescription>
            </CardHeader>
            <TrendChart points={report.trend} lang={lang} />
          </Card>

          {/* ---- Why profit moved ------------------------------------- */}
          {report.bridge && (
            <Card>
              <CardHeader>
                <CardTitle>{th ? "กำไรขั้นต้นเปลี่ยนเพราะอะไร" : "Why gross profit moved"}</CardTitle>
                <CardDescription>
                  {th
                    ? "ขายได้น้อยลง ขายถูกลง และซื้อแพงขึ้น เป็นคนละปัญหาที่ต้องแก้คนละแบบ — และแยกจากกันไม่ได้เลยถ้าดูแค่ตัวเลขรวม"
                    : "Selling less, selling cheaper and buying dearer are three different problems with three different fixes, and the headline cannot tell them apart"}
                </CardDescription>
              </CardHeader>
              <GpBridgeBar bridge={report.bridge} lang={lang} />
            </Card>
          )}

          {/* ---- Cross-sell and up-sell ------------------------------- */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{th ? "ขายพ่วง (Cross-sell)" : "Cross-sell"}</CardTitle>
                <CardDescription>
                  {th
                    ? "เรียงตาม lift ไม่ใช่ตามความถี่ — ถ้าเรียงตามความถี่จะได้แค่สินค้าขายดีจับคู่กับทุกอย่าง"
                    : "Ranked by lift, not by how often — ranking by frequency just finds the bestseller and pairs it with everything"}
                </CardDescription>
              </CardHeader>
              <CrossSellTable pairs={report.crossSell} minBoth={report.crossSellMinBoth} lang={lang} />
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{th ? "ขายรุ่นที่ดีกว่า (Up-sell)" : "Up-sell"}</CardTitle>
                <CardDescription>
                  {th
                    ? "สินค้าในหมวดเดียวกันที่ทำกำไรต่อหน่วยได้มากกว่าตัวที่ลูกค้าซื้อไปจริง"
                    : "Same-category products that earn more per unit than the one the customer actually took"}
                </CardDescription>
              </CardHeader>
              <UpSellTable steps={report.upSell} lang={lang} />
            </Card>
          </div>

          {/* ---- Coming back ------------------------------------------ */}
          <Card>
            <CardHeader>
              <CardTitle>{th ? "การกลับมาซื้อซ้ำ" : "Coming back"}</CardTitle>
              <CardDescription>
                {th
                  ? "วัดตลอดอายุลูกค้า ไม่ใช่เฉพาะช่วงที่เลือก — ไม่อย่างนั้นอัตราซื้อซ้ำจะดีขึ้นทุกครั้งที่ขยายช่วงเวลา"
                  : "Measured over each customer's whole history, not the selected window — otherwise the repeat rate improves every time somebody widens the dates"}
              </CardDescription>
            </CardHeader>
            <RetentionPanel retention={report.retention} lang={lang} />
          </Card>

          {/* ---- Mix -------------------------------------------------- */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{th ? "แยกตามช่องทางขาย" : "By channel"}</CardTitle>
                <CardDescription>
                  {th
                    ? "ช่องทางที่ขายได้มากที่สุดไม่จำเป็นต้องเป็นช่องทางที่กำไรดีที่สุด"
                    : "The channel that sells the most is not always the one that earns the most"}
                </CardDescription>
              </CardHeader>
              <MixTable
                rows={report.channels}
                lang={lang}
                emptyText={th ? "ไม่มีข้อมูลช่องทาง" : "No channel data."}
              />
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{th ? "แยกตามหมวดสินค้า" : "By category"}</CardTitle>
                <CardDescription>
                  {th
                    ? "หมวดสินค้าอ้างอิงจากแคตตาล็อกปัจจุบัน ไม่ใช่หมวด ณ วันที่ขาย"
                    : "Categories come from the catalogue as it stands now, not as it was on the day of sale"}
                </CardDescription>
              </CardHeader>
              <MixTable
                rows={report.categories}
                lang={lang}
                emptyText={th ? "ไม่มีข้อมูลหมวดสินค้า" : "No category data."}
              />
            </Card>
          </div>

          {/* ---- Products --------------------------------------------- */}
          <Card>
            <CardHeader>
              <CardTitle>{th ? "สินค้าที่ทำกำไรสูงสุด" : "Products earning the most"}</CardTitle>
              <CardDescription>
                {th
                  ? "เรียงตามกำไรขั้นต้น ไม่ใช่ยอดขาย — สินค้าที่ขายดีที่สุดอาจไม่ใช่สินค้าที่เลี้ยงธุรกิจ"
                  : "Ranked by gross profit, not turnover — the best seller is not always what pays for the business"}
              </CardDescription>
            </CardHeader>
            <MixTable
              rows={report.products}
              lang={lang}
              emptyText={
                th
                  ? "ยังไม่มีสินค้าที่บันทึกต้นทุนไว้ จึงคำนวณกำไรไม่ได้"
                  : "No product has a recorded cost yet, so no margin can be worked out."
              }
            />
          </Card>

          {(report.lossMakers.length > 0 || report.costMissing.length > 0) && (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {report.lossMakers.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>{th ? "ขายแล้วไม่ได้กำไร" : "Sold at or below cost"}</CardTitle>
                    <CardDescription>
                      {th
                        ? "ราคาขายหลังหักส่วนลดต่ำกว่าหรือเท่ากับต้นทุนที่บันทึกไว้ตอนขาย"
                        : "After discounts, the price did not cover the cost recorded on the line"}
                    </CardDescription>
                  </CardHeader>
                  <MixTable rows={report.lossMakers} lang={lang} emptyText="" limit={10} />
                </Card>
              )}

              {report.costMissing.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>{th ? "ยังไม่ได้บันทึกต้นทุน" : "Missing a cost"}</CardTitle>
                    <CardDescription>
                      {th
                        ? "ขายได้แต่ไม่มีต้นทุนบนรายการ กำไรของสินค้าเหล่านี้จึงยังไม่ทราบ ไม่ใช่ 100% — และไม่ถูกนับรวมในตารางด้านบน"
                        : "These sold with no cost on the line, so their margin is unknown rather than total — and they are left out of the ranking above"}
                    </CardDescription>
                  </CardHeader>
                  <MixTable rows={report.costMissing} lang={lang} emptyText="" limit={10} />
                </Card>
              )}
            </div>
          )}

          {/* ---- Customers and discounts ------------------------------ */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{th ? "ลูกค้ารายใหญ่" : "Biggest customers"}</CardTitle>
                <CardDescription>
                  {th
                    ? `${formatNumber(current.customers)} รายในช่วงนี้ · ใหม่ ${formatNumber(report.newCustomers)} · เคยซื้อแล้ว ${formatNumber(report.returningCustomers)}`
                    : `${formatNumber(current.customers)} buyers this period · ${formatNumber(report.newCustomers)} new · ${formatNumber(report.returningCustomers)} returning`}
                </CardDescription>
              </CardHeader>
              <MixTable
                rows={report.customers}
                lang={lang}
                emptyText={th ? "ไม่มีข้อมูลลูกค้า" : "No customer data."}
              />
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{th ? "ส่วนลดที่ให้ไป" : "What was given away"}</CardTitle>
                <CardDescription>
                  {th
                    ? "ส่วนลดคือรายได้ที่ไม่ได้เก็บ ไม่ใช่ค่าการตลาด จึงหักออกจากรายได้ก่อนคำนวณกำไร"
                    : "A discount is revenue that never arrived, not marketing spend, so it comes off the top line before any margin is worked out"}
                </CardDescription>
              </CardHeader>
              <div className="px-5 pb-5">
                <dl className="divide-y divide-[var(--color-border)] text-xs">
                  {(
                    [
                      ["coupon", th ? "คูปอง" : "Coupon"],
                      ["platform", th ? "แพลตฟอร์ม" : "Platform"],
                      ["member", th ? "สมาชิก" : "Member"],
                      ["point", th ? "แลกแต้ม" : "Points"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between py-2">
                      <dt className="text-[var(--color-ink-muted)]">{label}</dt>
                      <dd className="tabular font-medium text-[var(--color-ink)]">
                        {formatTHB(current.discounts[key])}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2.5">
                    <dt className="font-semibold text-[var(--color-ink)]">
                      {th ? "รวม (รวม VAT)" : "Total, inc-VAT"}
                    </dt>
                    <dd className="tabular font-semibold text-[var(--color-ink)]">
                      {formatTHB(current.discounts.total)}
                      {current.discounts.shareOfGross !== undefined && (
                        <span className="ml-2 font-normal text-[var(--color-ink-muted)]">
                          {formatPercent(current.discounts.shareOfGross)}{" "}
                          {th ? "ของราคาเต็ม" : "of list value"}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 border-t border-[var(--color-border)] pt-3 text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                  {th
                    ? `ค่าขนส่งที่เก็บจากลูกค้า ${formatTHB(current.shippingExVat)} (ไม่รวม VAT) นับเป็นรายได้ แต่ไม่มีต้นทุนสินค้าคู่กัน จึงไม่ถูกนำไปคิดอัตรากำไรขั้นต้น ต้นทุนการจัดส่งอยู่ในค่าใช้จ่ายคลังสินค้าตามงบ P&L`
                    : `Shipping charged to customers, ${formatTHB(current.shippingExVat)} ex-VAT, is revenue but carries no cost of goods, so it is kept out of the margin. The cost of delivering sits on the warehouse line in the P&L.`}
                </p>
              </div>
            </Card>
          </div>

          {/* ---- How these numbers were built ------------------------- */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <BadgePercent className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-ink-subtle)]" />
              <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                {th
                  ? `ทุกตัวเลขเป็นยอดไม่รวม VAT ฐานเดียวกับรายงาน P&L เพราะยอดขายเก็บรวม VAT ส่วนต้นทุนเก็บไม่รวม VAT — ถ้านำมาเทียบกันตรง ๆ อัตรากำไรจะสูงเกินจริงราวเจ็ดจุดทุกครั้ง · อัตรากำไรคิดจากรายได้ค่าสินค้าเท่านั้น · ส่วนลดระดับออเดอร์ถูกเฉลี่ยลงแต่ละรายการตามมูลค่า ยอดย่อยจึงรวมกลับเป็นยอดรวมได้พอดี · ช่วงนี้มีออเดอร์ที่ยกเลิก ${formatNumber(report.excluded.cancelled)} และคืนสินค้า ${formatNumber(report.excluded.returned)} รายการ ซึ่งไม่ถูกนับเป็นรายได้`
                  : `Every figure is ex-VAT, on the same basis as the P&L: sales are stored inc-VAT and costs ex-VAT, and comparing them as stored overstates margin by about seven points every time. Margin is measured on goods revenue only. Order-level discounts are apportioned across lines by value, so the breakdowns sum back to the totals. ${formatNumber(report.excluded.cancelled)} cancelled and ${formatNumber(report.excluded.returned)} returned orders fall in this period and count as revenue in none of it.`}
              </p>
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}
