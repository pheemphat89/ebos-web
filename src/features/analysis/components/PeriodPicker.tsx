import { monthStart, todayIso } from "@/domain/period";
import type { Lang } from "@/lib/i18n";

/**
 * The window everything on the page is measured over.
 *
 * A plain GET form, no client JavaScript: the period lives in the URL, so a
 * range worth looking at is a range worth sending to somebody, and the
 * browser's back button steps through the periods you actually looked at.
 *
 * The presets are here because typing two dates to answer "how was last
 * month" is three interactions too many, and the quarter boundaries are the
 * ones people get wrong when they do it by hand.
 */
export function PeriodPicker({
  from,
  to,
  lang,
}: {
  from: string;
  to: string;
  lang: Lang;
}) {
  const th = lang === "th";
  const today = todayIso();
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));

  const shift = (iso: string, days: number) => {
    const at = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
    return new Date(at + days * 86_400_000).toISOString().slice(0, 10);
  };

  const lastMonth = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;

  const presets = [
    { label: th ? "เดือนนี้" : "This month", from: monthStart(year, month), to: today },
    {
      label: th ? "เดือนที่แล้ว" : "Last month",
      from: monthStart(lastMonth.year, lastMonth.month),
      to: shift(monthStart(year, month), -1),
    },
    { label: th ? "30 วันล่าสุด" : "Last 30 days", from: shift(today, -29), to: today },
    { label: th ? "ไตรมาสนี้" : "This quarter", from: monthStart(year, quarterStartMonth), to: today },
    { label: th ? "ปีนี้" : "Year to date", from: `${year}-01-01`, to: today },
    { label: th ? "12 เดือนล่าสุด" : "Last 12 months", from: shift(today, -364), to: today },
  ];

  return (
    <section className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--color-ink-muted)]">
            {th ? "ตั้งแต่" : "From"}
          </span>
          <input
            type="date"
            name="from"
            defaultValue={from}
            max={to}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 text-sm text-[var(--color-ink)]"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--color-ink-muted)]">{th ? "ถึง" : "To"}</span>
          <input
            type="date"
            name="to"
            defaultValue={to}
            min={from}
            max={today}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 text-sm text-[var(--color-ink)]"
          />
        </label>

        <button
          type="submit"
          className="h-9 rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-foreground)]"
        >
          {th ? "ดูช่วงนี้" : "Apply"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--color-border)] pt-3">
        {presets.map((preset) => {
          const active = preset.from === from && preset.to === to;
          return (
            <a
              key={preset.label}
              href={`/analysis?from=${preset.from}&to=${preset.to}`}
              aria-current={active ? "true" : undefined}
              className="rounded-full border px-3 py-1 text-xs font-medium"
              style={
                active
                  ? {
                      borderColor: "var(--color-accent)",
                      backgroundColor: "var(--color-accent-subtle)",
                      color: "var(--color-accent)",
                    }
                  : { borderColor: "var(--color-border)", color: "var(--color-ink-muted)" }
              }
            >
              {preset.label}
            </a>
          );
        })}
      </div>
    </section>
  );
}
