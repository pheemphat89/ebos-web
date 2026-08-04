import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getChannelPerformance } from "@/features/reports/services/channel.service";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { getLocale } from "@/lib/i18n/locale";
import { formatTHB } from "@/lib/format";

export default async function ChannelPerformancePage() {
  const { data } = await requireDashboardSession();
  const [rows, locale] = await Promise.all([getChannelPerformance(data.companyId), getLocale()]);
  const t = locale === "th";

  const totalRevenue = rows.reduce((sum, r) => sum + r.revenueExVat, 0);
  const totalOrders = rows.reduce((sum, r) => sum + r.orders, 0);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/channel-performance"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "ผลตามช่องทางขาย" : "Channel Performance"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {t
            ? "รายได้และภาระส่วนลดแยกตามช่องทาง จากคำสั่งซื้อที่จัดส่งแล้ว รายได้แสดงแบบไม่รวม VAT เพื่อเทียบกับต้นทุนได้ตรง ส่วนลดและค่าจัดส่งระดับคำสั่งซื้อถูกนับครบหนึ่งครั้งต่อคำสั่งซื้อ"
            : "Revenue and discount load per channel, from fulfilled orders. Revenue is ex-VAT so it stays comparable to cost; order-level discounts and shipping are counted exactly once per order."}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีคำสั่งซื้อที่จัดส่งแล้ว" : "No fulfilled sales orders yet."}
        </p>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Kpi label={t ? "ช่องทางทั้งหมด" : "Channels"} value={String(rows.length)} />
            <Kpi label={t ? "คำสั่งซื้อ" : "Orders"} value={String(totalOrders)} />
            <Kpi label={t ? "รายได้รวม (ไม่รวม VAT)" : "Total revenue (ex-VAT)"} value={formatTHB(totalRevenue)} />
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t ? "ช่องทาง" : "Channel"}</TableHead>
                  <TableHead className="text-right">{t ? "คำสั่งซื้อ" : "Orders"}</TableHead>
                  <TableHead className="text-right">{t ? "จำนวนชิ้น" : "Units"}</TableHead>
                  <TableHead className="text-right">{t ? "รายได้ (ไม่รวม VAT)" : "Revenue (ex-VAT)"}</TableHead>
                  <TableHead className="text-right">{t ? "ยอดเฉลี่ย/คำสั่งซื้อ" : "AOV (ex-VAT)"}</TableHead>
                  <TableHead className="text-right">{t ? "ส่วนลด" : "Discount"}</TableHead>
                  <TableHead className="text-right">{t ? "% ส่วนลด" : "Disc. rate"}</TableHead>
                  <TableHead className="text-right">{t ? "สัดส่วนรายได้" : "Share"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.channel}>
                    <TableCell className="font-medium">
                      {r.channel === "—" ? (
                        <span className="text-[var(--color-ink-muted)]">{t ? "ไม่ระบุช่องทาง" : "Unattributed"}</span>
                      ) : (
                        r.channel
                      )}
                    </TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{r.orders}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{r.units}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs font-semibold">
                      {formatTHB(r.revenueExVat)}
                    </TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(r.aovExVat)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                      {formatTHB(r.discountIncVat)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-[var(--font-mono)] text-xs ${
                        r.discountRate > 0.2 ? "font-semibold text-[var(--color-danger)]" : ""
                      }`}
                    >
                      {(r.discountRate * 100).toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">
                      {(r.revenueShare * 100).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
            {t
              ? "% ส่วนลดที่สูงกว่า 20% จะถูกเน้นสีแดง — ช่องทางนั้นอาจซื้อยอดขายมาด้วยมาร์จิ้น"
              : "A discount rate above 20% is highlighted — that channel may be buying revenue with margin."}
          </p>
        </>
      )}
    </AppShell>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="text-xs text-[var(--color-ink-muted)]">{label}</div>
      <div className="mt-1 font-[var(--font-mono)] text-lg font-semibold text-[var(--color-ink)]">{value}</div>
    </div>
  );
}
