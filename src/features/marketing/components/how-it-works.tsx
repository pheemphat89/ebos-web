import { Card } from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n/dictionary";

export function HowItWorks({ dict }: { dict: Dictionary }) {
  const steps = [
    {
      num: "01",
      title: dict.marketing.howStep1Title,
      body: dict.marketing.howStep1Body,
      tags: ["Manual", "Excel/CSV", "Google Sheets", "POS"],
    },
    {
      num: "02",
      title: dict.marketing.howStep2Title,
      body: dict.marketing.howStep2Body,
      tags: ["CFO", "CMO", "COO", "+ more"],
    },
    {
      num: "03",
      title: dict.marketing.howStep3Title,
      body: dict.marketing.howStep3Body,
      tags: ["Grounded in your data"],
    },
  ];

  return (
    <section id="how" className="border-t border-white/10 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-9 max-w-xl">
          <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-white md:text-[28px]">
            {dict.marketing.howTitle}
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-muted)]">{dict.marketing.howSub}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.num} className="border-white/10 bg-[var(--color-surface)] p-5">
              <div className="mb-3 font-[var(--font-mono)] text-xs text-[var(--color-warning)]">{step.num}</div>
              <h3 className="mb-2 font-[var(--font-display)] text-base font-semibold text-white">{step.title}</h3>
              <p className="mb-3 text-[13px] leading-relaxed text-[var(--color-ink-muted)]">{step.body}</p>
              <div className="flex flex-wrap gap-1.5">
                {step.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--color-brand-subtle)]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-brand)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
