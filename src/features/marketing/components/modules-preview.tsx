import { Card } from "@/components/ui/card";
import { getModuleCopy } from "../data/modules";
import type { Dictionary, Locale } from "@/lib/i18n/dictionary";

export function ModulesPreview({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const moduleCopy = getModuleCopy(locale);
  return (
    <section id="modules" className="border-t border-white/10 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-9 max-w-xl">
          <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-white md:text-[28px]">
            {dict.marketing.modulesTitle}
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-muted)]">{dict.marketing.modulesSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {moduleCopy.map((mod) => (
            <Card key={mod.id} className="border-white/10 bg-[var(--color-surface)] p-4">
              <div className="mb-2.5 h-7 w-7 rounded-md bg-[var(--color-warning)]/15" />
              <div className="text-[13px] font-semibold text-white">{mod.name}</div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
