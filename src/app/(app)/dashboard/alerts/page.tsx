import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getAlerts } from "@/features/reports/services/alerts.service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLocale } from "@/lib/i18n/locale";

export default async function AlertCenterPage() {
  const { data } = await requireDashboardSession();
  const [alerts, locale] = await Promise.all([getAlerts(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/dashboard/alerts"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "ศูนย์แจ้งเตือน" : "Alert Center"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "สัญญาณจากข้อมูลจริงที่ตรวจพบตอนนี้ ไม่ใช่ AI สร้างขึ้น" : "Deterministic signals from your real data right now — not AI-generated."}
        </p>
      </div>

      {alerts.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ไม่มีสัญญาณเตือนตอนนี้" : "Nothing needs attention right now."}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {alerts.map((alert, i) => (
            <Link key={i} href={alert.href as never} className="block">
              <Card className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-[var(--color-brand)]">
                <span className="text-sm text-[var(--color-ink)]">{t ? alert.messageTh : alert.messageEn}</span>
                <Badge variant={alert.severity}>{alert.severity === "danger" ? (t ? "ด่วน" : "Critical") : (t ? "เฝ้าระวัง" : "Warning")}</Badge>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
