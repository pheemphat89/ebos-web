import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STREAM_CATALOG, type MethodDef } from "@/domain/ingestion/stream.types";
import { listConnections, listRecentRuns } from "@/features/ingestion/services/connection.repository";
import { getLocale } from "@/lib/i18n/locale";

/**
 * The Execution ingestion map: every stream, every way data can arrive,
 * and whether that way works right now. Methods needing a credential we
 * cannot obtain (POS vendor token, Meta access token, LINE channel secret)
 * say exactly what is missing rather than implying they are ready.
 */
export default async function DataSourcesPage() {
  const { data } = await requireDashboardSession();
  const [connections, runs, locale] = await Promise.all([
    listConnections(data.companyId),
    listRecentRuns(data.companyId, 8),
    getLocale(),
  ]);
  const t = locale === "th";

  const connectionCount = new Map<string, number>();
  for (const c of connections) {
    const key = `${c.stream}:${c.method}`;
    connectionCount.set(key, (connectionCount.get(key) ?? 0) + 1);
  }

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/data-sources"
    >
      <div className="mb-8">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "แหล่งข้อมูล" : "Data sources"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {t
            ? "ทุกรายงานสร้างจากข้อมูลที่เข้ามาทางนี้ ทุกวิธีนำเข้าจะผ่านการตรวจสอบชุดเดียวกัน ข้อมูลที่นำเข้าทางหนึ่งจึงให้ผลเหมือนกับอีกทางเสมอ"
            : "Every report is built from data that arrives here. All methods run through the same validation, so a row that imports one way imports identically the other ways."}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {STREAM_CATALOG.map((stream) => (
          <Card key={stream.stream} className="p-5">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                {t ? stream.labelTh : stream.labelEn}
              </h2>
            </div>
            <p className="mb-4 text-xs text-[var(--color-ink-muted)]">
              {t ? stream.descriptionTh : stream.descriptionEn}
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {stream.methods.map((method) => (
                <MethodCard
                  key={`${stream.stream}-${method.method}`}
                  method={method}
                  locale={locale}
                  connected={connectionCount.get(`${stream.stream}:${method.method}`) ?? 0}
                />
              ))}
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold text-[var(--color-ink)]">
        {t ? "ประวัติการนำเข้าล่าสุด" : "Recent imports"}
      </h2>
      {runs.length === 0 ? (
        <Card className="p-6 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีการนำเข้าข้อมูล" : "Nothing has been imported yet."}
        </Card>
      ) : (
        <Card className="divide-y divide-[var(--color-border)] p-0">
          {runs.map((run) => (
            <div key={run.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div>
                <span className="text-sm text-[var(--color-ink)]">
                  {run.stream} · {run.method}
                </span>
                <div className="text-[11px] text-[var(--color-ink-muted)]">
                  {new Date(run.created_at).toLocaleString(t ? "th-TH" : "en-GB")}
                </div>
              </div>
              <div className="text-right">
                <span className="font-[var(--font-mono)] text-xs text-[var(--color-ink)]">
                  {run.rows_imported}/{run.rows_received}
                </span>
                {run.error && <div className="max-w-md text-[11px] text-[var(--color-danger)]">{run.error}</div>}
              </div>
            </div>
          ))}
        </Card>
      )}
    </AppShell>
  );
}

function MethodCard({
  method,
  locale,
  connected,
}: {
  method: MethodDef;
  locale: "th" | "en";
  connected: number;
}) {
  const t = locale === "th";
  const label = t ? method.labelTh : method.labelEn;

  if (method.availability === "needs_key") {
    return (
      <div className="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-[var(--color-ink-muted)]">{label}</span>
          <Badge variant="neutral">{t ? "รอข้อมูลรับรอง" : "Needs credentials"}</Badge>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
          {t ? method.requiresTh : method.requiresEn}
        </p>
      </div>
    );
  }

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[var(--color-ink)]">{label}</span>
        {connected > 0 ? (
          <Badge variant="success">{t ? `เชื่อมต่อแล้ว ${connected}` : `${connected} connected`}</Badge>
        ) : (
          <Badge variant="success">{t ? "พร้อมใช้" : "Ready"}</Badge>
        )}
      </div>
      <p className="text-[11px] text-[var(--color-ink-muted)]">{t ? "กดเพื่อเปิดใช้งาน" : "Open to use it"}</p>
    </>
  );

  if (!method.href) {
    return <div className="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] p-3">{body}</div>;
  }

  return (
    <Link
      href={method.href as never}
      className="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] p-3 transition-colors hover:border-[var(--color-brand)]"
    >
      {body}
    </Link>
  );
}
