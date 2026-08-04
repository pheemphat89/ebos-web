import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n/dictionary";

export function Hero({ dict }: { dict: Dictionary }) {
  const heroKpis = [
    { label: dict.dashboard.revenue, value: "฿1.84M" },
    { label: dict.dashboard.grossMargin, value: "41.3%" },
    { label: dict.dashboard.cashOnHand, value: "฿612K" },
    { label: dict.dashboard.roas, value: "3.4x" },
  ];

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-6 pb-16 pt-10 md:grid-cols-[1.05fr_0.95fr] md:items-center md:pb-24 md:pt-16">
      <div>
        <div className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[var(--color-brand)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-warning)]" />
          {dict.marketing.eyebrow}
        </div>
        <h1 className="font-[var(--font-display)] text-4xl font-semibold leading-[1.1] tracking-tight text-white md:text-5xl">
          {dict.marketing.heroTitle}
        </h1>
        <p className="mt-5 max-w-[460px] text-base leading-relaxed text-[var(--color-ink-muted)]">
          {dict.marketing.heroSub}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link href="/signup" className={buttonVariants({ variant: "brand", size: "lg" })}>
            {dict.marketing.heroCta}
          </Link>
          <Link href="#pricing" className="text-[13.5px] font-semibold text-white hover:underline">
            {dict.marketing.heroSeePlans}
          </Link>
        </div>
        <p className="mt-5 text-xs text-[var(--color-ink-muted)]">{dict.marketing.heroTrust}</p>
      </div>

      <Card className="border-white/10 bg-[var(--color-surface)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-[var(--font-mono)] text-xs font-semibold text-white">Siam Roastery Co.</span>
          <span className="rounded-full bg-[var(--color-brand-subtle)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-warning)]">
            🐝 BEE PLAN
          </span>
        </div>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {heroKpis.map((kpi) => (
            <div key={kpi.label} className="rounded-lg bg-white/5 px-3 py-2.5">
              <div className="text-[10px] text-[var(--color-ink-muted)]">{kpi.label}</div>
              <div className="font-[var(--font-mono)] text-[15px] font-medium text-white">{kpi.value}</div>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-[var(--color-brand-subtle)]/10 px-3 py-2.5 text-[11.5px] leading-relaxed text-[var(--color-warning)]">
          <span className="font-[var(--font-mono)] font-semibold">CFO:</span> Margin dipped on
          recent lot cost. Runway still healthy — no action needed yet.
        </div>
      </Card>
    </div>
  );
}
