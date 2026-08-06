import { AlertTriangle, Eye, TrendingUp } from "lucide-react";
import { formatTHB } from "@/lib/format";
import type { Finding, Severity } from "../types/analysis-insights";
import type { Lang } from "@/lib/i18n";

/**
 * The read-out, ranked by money at stake.
 *
 * Deliberately the first thing on the page, above the KPIs. The tables
 * below are the evidence; this is the part somebody can act on before the
 * meeting starts, and burying it under six tiles would mean it is only ever
 * read by people who already knew what to look for.
 *
 * Each card carries its own figures so a claim can be checked against the
 * tables further down rather than believed. Nothing here is generated
 * language — see analysis-insights.ts.
 */

const STYLE: Record<Severity, { icon: typeof AlertTriangle; colour: string; tint: string; label: { en: string; th: string } }> = {
  risk: {
    icon: AlertTriangle,
    colour: "var(--color-danger)",
    tint: "var(--color-danger-subtle)",
    label: { en: "Costing money", th: "กำลังเสียเงิน" },
  },
  opportunity: {
    icon: TrendingUp,
    colour: "var(--color-success)",
    tint: "var(--color-success-subtle)",
    label: { en: "Money available", th: "โอกาสได้เพิ่ม" },
  },
  watch: {
    icon: Eye,
    colour: "var(--color-warning)",
    tint: "var(--color-warning-subtle)",
    label: { en: "Worth watching", th: "ควรจับตา" },
  },
};

export function FindingList({ findings, lang }: { findings: Finding[]; lang: Lang }) {
  const th = lang === "th";

  if (findings.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-xs text-[var(--color-ink-muted)]">
        {th
          ? "ไม่มีข้อสังเกตที่ผ่านเกณฑ์ในช่วงนี้ — ไม่ได้แปลว่าไม่มีอะไรน่าสนใจ แต่แปลว่ายังไม่มีอะไรใหญ่พอที่จะสรุปได้อย่างมั่นใจ"
          : "Nothing cleared the thresholds this period. That is not the same as nothing being interesting — it means nothing was large enough to state with confidence."}
      </p>
    );
  }

  return (
    <ol className="divide-y divide-[var(--color-border)]">
      {findings.map((finding, i) => {
        const style = STYLE[finding.severity];
        const Icon = style.icon;
        return (
          <li key={finding.id} className="flex gap-3 p-5">
            <div
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: style.tint }}
            >
              <Icon className="h-4 w-4" style={{ color: style.colour }} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: style.colour }}>
                  {i + 1}. {th ? style.label.th : style.label.en}
                </span>
                <span className="tabular text-[11px] font-semibold text-[var(--color-ink-muted)]">
                  {formatTHB(finding.money)}
                </span>
              </div>

              <h4 className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                {th ? finding.title.th : finding.title.en}
              </h4>

              <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {th ? finding.detail.th : finding.detail.en}
              </p>

              {finding.evidence.length > 0 && (
                <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
                  {finding.evidence.map((item) => (
                    <div key={item.label.en} className="flex flex-col">
                      <dt className="text-[10px] text-[var(--color-ink-subtle)]">
                        {th ? item.label.th : item.label.en}
                      </dt>
                      <dd className="tabular text-xs font-medium text-[var(--color-ink)]">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
