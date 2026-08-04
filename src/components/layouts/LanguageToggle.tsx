"use client";

import { useFormStatus } from "react-dom";
import { toggleLangAction } from "@/lib/lang-action";
import type { Lang } from "@/lib/i18n";

/**
 * Flips between Thai and English.
 *
 * A real <form> submission rather than an onClick handler: Next.js then
 * owns the request, awaits the Server Action, applies its revalidation and
 * re-renders with the new language. A click handler calling the action
 * inside startTransition returns before revalidation lands, so the UI
 * keeps rendering the previous language.
 */
export function LanguageToggle({ lang }: { lang: Lang }) {
  const next: Lang = lang === "en" ? "th" : "en";

  return (
    <form action={toggleLangAction}>
      <input type="hidden" name="next" value={next} />
      <ToggleButton lang={lang} next={next} />
    </form>
  );
}

function ToggleButton({ lang, next }: { lang: Lang; next: Lang }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={next === "th" ? "เปลี่ยนเป็นภาษาไทย" : "Switch to English"}
      className="flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition-opacity hover:bg-[var(--color-surface)] disabled:opacity-50"
    >
      <span aria-hidden="true">{lang === "en" ? "🇹🇭" : "🇬🇧"}</span>
      <span className="hidden sm:inline">{lang === "en" ? "ภาษาไทย" : "English"}</span>
    </button>
  );
}
