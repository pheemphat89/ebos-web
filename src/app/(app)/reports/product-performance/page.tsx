import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getProductPerformance } from "@/features/reports/services/reports.service";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { getLocale } from "@/lib/i18n/locale";
import { formatTHB } from "@/lib/format";

export default async function ProductPerformancePage() {
  const { data } = await requireDashboardSession();
  const [rows, locale] = await Promise.all([getProductPerformance(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/product-performance"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "ผลตามสินค้า" : "Product Performance"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "หน่วยที่ขายและรายได้ต่อสินค้า จากคำสั่งซื้อที่จัดส่งแล้วเท่านั้น" : "Units sold and revenue per product, from fulfilled sales orders only."}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีคำสั่งซื้อที่จัดส่งแล้ว" : "No fulfilled sales orders yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
              <TableHead className="text-right">{t ? "จำนวนที่ขาย" : "Units sold"}</TableHead>
              <TableHead className="text-right">{t ? "รายได้ (ไม่รวม VAT)" : "Revenue (ex-VAT)"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.productId}>
                <TableCell className="font-[var(--font-mono)] text-xs">{r.sku}</TableCell>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{r.quantitySold}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(r.revenueExVat)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
