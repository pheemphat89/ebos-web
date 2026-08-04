import type { Dictionary } from "@/lib/i18n/dictionary";

export function SiteFooter({ dict }: { dict: Dictionary }) {
  return (
    <footer className="border-t border-white/10 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-xs text-[var(--color-ink-muted)] md:flex-row">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-md bg-[var(--color-brand)]" />
          <span className="font-semibold text-white">{dict.marketing.brand}</span>
        </div>
        <div>{dict.marketing.footerCopyright}</div>
      </div>
    </footer>
  );
}
