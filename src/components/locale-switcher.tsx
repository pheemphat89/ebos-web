import { setLocaleAction } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/i18n/dictionary";
import { cn } from "@/lib/utils";

interface LocaleSwitcherProps {
  current: Locale;
  labels: { switchTo: string; current: string };
}

const OPTIONS: { value: Locale; label: string }[] = [
  { value: "th", label: "ไทย" },
  { value: "en", label: "English" },
];

/**
 * Server Component — just two forms posting to the same server action, no
 * client JS needed for a two-option toggle.
 */
export function LocaleSwitcher({ current, labels }: LocaleSwitcherProps) {
  return (
    <div className="inline-flex overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)]">
      {OPTIONS.map((opt) => {
        const isCurrent = opt.value === current;
        return (
          <form key={opt.value} action={setLocaleAction}>
            <input type="hidden" name="locale" value={opt.value} />
            <button
              type="submit"
              disabled={isCurrent}
              title={isCurrent ? labels.current : `${labels.switchTo} ${opt.label}`}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold transition-colors",
                isCurrent
                  ? "bg-[var(--color-brand)] text-[var(--color-brand-foreground)]"
                  : "bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:bg-[var(--color-canvas-subtle)]"
              )}
            >
              {opt.label}
            </button>
          </form>
        );
      })}
    </div>
  );
}
