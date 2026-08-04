import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getSupplierReport } from "@/features/reports/services/reports.service";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { getLocale } from "@/lib/i18n/locale";
import { formatTHB } from "@/lib/format";

export default async function SupplierReportPage() {
  const { data } = await requireDashboardSession();
  const [rows, locale] = await Promise.all([getSupplierReport(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/supplier-report"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "รายงานซัพพลายเออร์" : "Supplier Report"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "จำนวนใบสั่งซื้อและยอดใช้จ่ายรวมต่อซัพพลายเออร์" : "Purchase order count and total spend per supplier."}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีซัพพลายเออร์" : "No suppliers yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "รหัส" : "Code"}</TableHead>
              <TableHead>{t ? "ชื่อ" : "Name"}</TableHead>
              <TableHead className="text-right">{t ? "จำนวนใบสั่งซื้อ" : "Purchase orders"}</TableHead>
              <TableHead className="text-right">{t ? "ยอดใช้จ่ายรวม" : "Total spend"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.supplierId}>
                <TableCell className="font-[var(--font-mono)] text-xs">{r.code ?? "—"}</TableCell>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{r.poCount}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(r.totalSpend)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
