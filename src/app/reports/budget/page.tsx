import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { VarianceTable } from "@/features/pnl/components/VarianceTable";
import { getPnlReport } from "@/features/pnl/services/pnl.service";
import { higherIsBetter, toDate } from "@/features/pnl/types/pnl-statement";
import { formatTHB } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

/**
 * Budget & Forecast.
 *
 * Reads getPnlReport — the SAME service the P&L uses, not a second
 * implementation. The plan lives in one place and is keyed in one place;
 * this screen is the other question asked of it, which is not "what does
 * the year look like month by month" but "are we on it".
 *
 * Lives under Reports rather than its own nav group: it has no data of its
 * own, so a separate top-level entry only meant another click to reach a
 * different view of the same report.
 */
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  const requested = Number(raw);
  const year =
    Number.isInteger(requested) && requested > 1999 && requested < 2101
      ? requested
      : new Date().getUTCFullYear();

  const [lang, role, report] = await Promise.all([
    getLang(),
    requireGroup("reports"),
    getPnlReport(year),
  ]);

  const th = lang === "th";
  const blocked = report.readiness !== "ok";

  const revenue = report.statement.rows.find((row) => row.id === "revenue");
  const net = report.statement.rows.find((row) => row.id === "net_profit");

  /** The two lines somebody is actually held to. */
  const headlines = [revenue, net].filter((row): row is NonNullable<typeof row> => Boolean(row));

  return (
    <AppShell
      title={tr("budgetForecast", lang)}
      subtitle={
        th
          ? `เทียบแผนกับผลจริง — ยอดจริงถึง ${report.closedThrough}`
          : `Plan against reality — actuals to ${report.closedThrough}`
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={report.readiness} message={report.message} lang={lang} />

      {!blocked && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {headlines.map((row) => {
            const ytd = toDate(row.series, report.monthStates);
            const good = higherIsBetter(row);
            const ytdVariance = good ? ytd.actual - ytd.budget : ytd.budget - ytd.actual;
            const fyVariance = good
              ? row.series.total.estimate - row.series.total.budget
              : row.series.total.budget - row.series.total.estimate;

            return (
              <div
                key={row.id}
                className="rounded-xl border px-4 py-3"
                style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
              >
                <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
                  {row.label[lang]}
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-lg font-semibold" style={{ color: "var(--foreground)" }}>
                    {formatTHB(ytd.actual)}
                  </span>
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: ytdVariance >= 0 ? "#15803d" : "#b91c1c" }}
                  >
                    {ytdVariance >= 0 ? "+" : ""}
                    {formatTHB(ytdVariance)}
                  </span>
                  <span className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
                    {th ? "เทียบงบสะสม" : "vs budget, year to date"}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px]" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ทั้งปีประมาณ " : "Full year estimate "}
                  <span className="font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                    {formatTHB(row.series.total.estimate)}
                  </span>{" "}
                  <span style={{ color: fyVariance >= 0 ? "#15803d" : "#b91c1c" }}>
                    ({fyVariance >= 0 ? "+" : ""}
                    {formatTHB(fyVariance)} {th ? "เทียบงบ" : "vs budget"})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VarianceTable lang={lang} report={report} statement={report.statement} />
    </AppShell>
  );
}
