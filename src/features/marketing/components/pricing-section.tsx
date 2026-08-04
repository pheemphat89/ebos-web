import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PLAN_CATALOG } from "@/domain/plans/plan.catalog";
import { PRICING_COPY, getPlanFeatureLines } from "../data/pricing";
import type { Dictionary, Locale } from "@/lib/i18n/dictionary";

export function PricingSection({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const t = locale === "th";
  return (
    <section id="pricing" className="border-t border-white/10 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-9 max-w-xl">
          <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-white md:text-[28px]">
            {dict.marketing.pricingTitle}
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-muted)]">{dict.marketing.pricingSub}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {PRICING_COPY.map((copy) => {
            const plan = PLAN_CATALOG[copy.planId];
            const features = getPlanFeatureLines(copy.planId, locale);
            return (
              <Card
                key={copy.planId}
                className={cn(
                  "relative border-white/10 bg-[var(--color-surface)] p-6",
                  copy.popular && "border-2 border-[var(--color-brand)]"
                )}
              >
                {copy.popular && (
                  <span className="absolute -top-2.5 left-5 rounded-full bg-[var(--color-brand)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-brand-foreground)]">
                    {t ? "ยอดนิยม" : "Most popular"}
                  </span>
                )}
                <div className="mb-0.5 font-[var(--font-display)] text-lg font-semibold text-white">
                  {copy.emoji} {plan.name}
                </div>
                <div className="mb-3.5 text-[11.5px] text-[var(--color-ink-muted)]">{plan.tier}</div>
                <div className="mb-3.5 font-[var(--font-mono)] text-[22px] text-white">
                  {copy.price}
                  {copy.price !== "Custom" && (
                    <span className="font-[var(--font-sans)] text-[11.5px] text-[var(--color-ink-muted)]">/mo</span>
                  )}
                </div>
                <ul className="flex flex-col gap-1.5 text-[12.5px] leading-relaxed text-[var(--color-ink-muted)]">
                  {features.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={cn(
                    "mt-5 block text-center",
                    copy.popular
                      ? buttonVariants({ variant: "brand" })
                      : cn(buttonVariants({ variant: "outline" }), "border-white/20 text-white hover:bg-white/10")
                  )}
                >
                  {t ? copy.ctaLabelTh : copy.ctaLabelEn}
                </Link>
              </Card>
            );
          })}
        </div>
        <p className="mt-6 text-center text-[13px] text-[var(--color-ink-muted)]">{dict.marketing.pricingFoot}</p>
      </div>
    </section>
  );
}
