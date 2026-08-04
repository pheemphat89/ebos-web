import { Card } from "@/components/ui/card";
import { getAdvisorCopy } from "../data/advisors";
import type { Dictionary, Locale } from "@/lib/i18n/dictionary";

export function BoardPreview({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const advisorCopy = getAdvisorCopy(locale);
  return (
    <section id="board" className="border-t border-white/10 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-9 max-w-xl">
          <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-white md:text-[28px]">
            {dict.marketing.boardTitle}
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-muted)]">{dict.marketing.boardSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {advisorCopy.map((advisor) => (
            <Card key={advisor.id} className="border-white/10 bg-[var(--color-surface)] p-4">
              <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-brand-subtle)]/10 font-[var(--font-mono)] text-[11px] font-bold text-[var(--color-brand)]">
                {advisor.role}
              </div>
              <div className="mb-1 text-[13.5px] font-semibold text-white">{advisor.domain}</div>
              <div className="text-[11.5px] leading-relaxed text-[var(--color-ink-muted)]">{advisor.description}</div>
            </Card>
          ))}
          <a
            href="#pricing"
            className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-brand-subtle)]/10 p-4 text-center text-[12.5px] font-semibold leading-snug text-[var(--color-brand)] transition-colors hover:bg-[var(--color-brand-subtle)]/20"
          >
            {dict.marketing.boardSeeMore}
          </a>
        </div>
      </div>
    </section>
  );
}
