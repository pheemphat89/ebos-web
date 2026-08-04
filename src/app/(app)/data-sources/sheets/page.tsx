import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listConnections } from "@/features/ingestion/services/connection.repository";
import { SheetConnectForm } from "@/features/ingestion/components/sheet-connect-form";
import { SheetSyncButton } from "@/features/ingestion/components/sheet-sync-button";
import { getLocale } from "@/lib/i18n/locale";

export default async function SheetsPage() {
  const { data } = await requireDashboardSession();
  const [connections, locale] = await Promise.all([listConnections(data.companyId), getLocale()]);
  const t = locale === "th";
  const sheets = connections.filter((c) => c.method === "google_sheet");

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/data-sources"
    >
      <Link
        href={"/data-sources" as never}
        className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
      >
        {t ? "← กลับไปแหล่งข้อมูล" : "← Back to data sources"}
      </Link>
      <h1 className="mb-1 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        {t ? "Google Sheets" : "Google Sheets"}
      </h1>
      <p className="mb-6 text-sm text-[var(--color-ink-muted)]">
        {t
          ? "ซิงก์บันทึกการขายจาก Google Sheet ที่เผยแพร่แล้ว กดซิงก์ซ้ำได้ปลอดภัย เพราะคำสั่งขายที่มีเลขที่ซ้ำจะถูกข้าม"
          : "Sync sales records from a published Google Sheet. Re-syncing is safe — orders whose order_no already exists are skipped."}
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SheetConnectForm locale={locale} />

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">
            {t ? `ชีตที่เชื่อมต่อแล้ว (${sheets.length})` : `Connected sheets (${sheets.length})`}
          </h2>
          {sheets.length === 0 ? (
            <Card className="p-5 text-center text-sm text-[var(--color-ink-muted)]">
              {t ? "ยังไม่มีชีตที่เชื่อมต่อ" : "No sheets connected yet."}
            </Card>
          ) : (
            sheets.map((c) => (
              <Card key={c.id} className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--color-ink)]">{c.name}</span>
                  <Badge variant={c.status === "error" ? "danger" : "success"}>
                    {c.status === "error" ? (t ? "ผิดพลาด" : "Error") : t ? "พร้อมใช้งาน" : "Active"}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {c.last_sync_at
                    ? t
                      ? `ซิงก์ล่าสุด ${new Date(c.last_sync_at).toLocaleString("th-TH")}`
                      : `Last synced ${new Date(c.last_sync_at).toLocaleString("en-GB")}`
                    : t
                      ? "ยังไม่เคยซิงก์"
                      : "Never synced"}
                </p>
                {c.last_error && <p className="text-xs text-[var(--color-danger)]">{c.last_error}</p>}
                <SheetSyncButton connectionId={c.id} locale={locale} />
              </Card>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
