import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getRevenueTrend } from "@/features/reports/services/trend.service";
import { Card } from "@/components/ui/card";
import { getLocale } from "@/lib/i18n/locale";
import { formatTHB } from "@/lib/format";

export default async function TrendPage() {
  const { data } = await requireDashboardSession();
  const [months, locale] = await Promise.all([getRevenueTrend(data.companyId), getLocale()]);
  const t = locale === "th";
  const max = Math.max(1, ...months.map((m) => m.revenueExVat));

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/dashboard/trend"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "แนวโน้ม" : "Trend"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "รายได้ (ไม่รวม VAT) ต่อเดือน จากคำสั่งซื้อที่จัดส่งแล้ว 6 เดือนล่าสุด" : "Monthly revenue (ex-VAT) from fulfilled sales orders, trailing 6 months."}
        </p>
      </div>

      <Card className="p-6">
        <div className="flex items-end gap-4" style={{ height: 200 }}>
          {months.map((m) => (
            <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
              <span className="font-[var(--font-mono)] text-[10px] text-[var(--color-ink-muted)]">
                {formatTHB(m.revenueExVat)}
              </span>
              <div
                className="w-full rounded-t-md bg-[var(--color-brand)]"
                style={{ height: `${Math.max(4, (m.revenueExVat / max) * 160)}px` }}
              />
              <span className="text-[10px] text-[var(--color-ink-muted)]">{m.month}</span>
            </div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}
