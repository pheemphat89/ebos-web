import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getForecastViewModel } from "@/features/forecast/services/forecast.service";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getLocale } from "@/lib/i18n/locale";

export default async function ForecastPage() {
  const { data } = await requireDashboardSession();
  const [forecast, locale] = await Promise.all([getForecastViewModel(data.companyId), getLocale()]);
  const t = locale === "th";
  const reorderCount = forecast.filter((f) => f.needsReorder).length;

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/forecast"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "พยากรณ์" : "Forecast"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t
            ? "ความต้องการเฉลี่ย 3 เดือนล่าสุดจากคำสั่งขายที่จัดส่งแล้ว เทียบกับสต็อกคงเหลือ"
            : "Trailing 3-month average demand from fulfilled sales orders, compared to stock on hand."}
          {reorderCount > 0 && (
            <span className="font-semibold text-[var(--color-danger)]">
              {" "}
              {t ? `สินค้า ${reorderCount} รายการต้องสั่งซื้อเพิ่มเร็วๆ นี้` : `${reorderCount} product${reorderCount === 1 ? " needs" : "s need"} reordering soon.`}
            </span>
          )}
        </p>
      </div>

      {forecast.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีสินค้าที่ใช้งานอยู่" : "No active products yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
              <TableHead className="text-right">{t ? "ความต้องการเฉลี่ย/เดือน" : "Avg monthly demand"}</TableHead>
              <TableHead className="text-right">{t ? "สต็อกคงเหลือ" : "Stock on hand"}</TableHead>
              <TableHead className="text-right">{t ? "สต็อกพอใช้ได้กี่เดือน" : "Months of stock left"}</TableHead>
              <TableHead>{t ? "สัญญาณ" : "Signal"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {forecast.map((f) => (
              <TableRow key={f.productId}>
                <TableCell className="font-[var(--font-mono)] text-xs">{f.sku}</TableCell>
                <TableCell>
                  <Link
                    href={`/inventory/${f.productId}` as never}
                    className="font-medium hover:text-[var(--color-warning)] hover:underline"
                  >
                    {f.productName}
                  </Link>
                </TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">
                  {f.avgMonthlyDemand.toFixed(1)}
                </TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{f.stockOnHand}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">
                  {f.monthsOfStockRemaining === null ? "—" : f.monthsOfStockRemaining.toFixed(1)}
                </TableCell>
                <TableCell>
                  {f.needsReorder ? (
                    <Badge variant="danger">{t ? "ต้องสั่งซื้อเร็วๆ นี้" : "Reorder soon"}</Badge>
                  ) : f.avgMonthlyDemand > 0 ? (
                    <Badge variant="success">{t ? "ปกติ" : "Healthy"}</Badge>
                  ) : (
                    <Badge variant="neutral">{t ? "ไม่มีประวัติการขาย" : "No sales history"}</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
