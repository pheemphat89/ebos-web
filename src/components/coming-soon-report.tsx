import { Card } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n/dictionary";

interface ComingSoonReportProps {
  labelEn: string;
  labelTh: string;
  locale: Locale;
  /** Why there's nothing here yet — e.g. "no customer data model exists" — shown in both languages. */
  reasonEn: string;
  reasonTh: string;
}

/**
 * Honest placeholder for any report/planning item with no real data model
 * behind it yet (most of CRM and Accounting, several Sales/Marketing/
 * Operation reports — see report-catalog.ts). Same principle used
 * everywhere else in HIVE: never fabricate numbers, say plainly what's
 * missing instead.
 */
export function ComingSoonReport({ labelEn, labelTh, locale, reasonEn, reasonTh }: ComingSoonReportProps) {
  const label = locale === "th" ? labelTh : labelEn;
  const reason = locale === "th" ? reasonTh : reasonEn;
  const notBuilt = locale === "th" ? "ยังไม่พร้อมใช้งาน" : "Not available yet";

  return (
    <div>
      <h1 className="mb-2 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">{label}</h1>
      <Card className="p-6">
        <p className="mb-1 text-sm font-semibold text-[var(--color-ink)]">{notBuilt}</p>
        <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">{reason}</p>
      </Card>
    </div>
  );
}
