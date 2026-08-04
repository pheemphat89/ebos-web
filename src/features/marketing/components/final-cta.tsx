import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionary";

export function FinalCta({ dict }: { dict: Dictionary }) {
  return (
    <div className="border-t border-white/10 py-16 text-center md:py-20">
      <h2 className="mx-auto max-w-md font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-white md:text-[32px]">
        {dict.marketing.finalTitle}
      </h2>
      <p className="mt-3 text-[14px] text-[var(--color-ink-muted)]">{dict.marketing.finalSub}</p>
      <Link href="/signup" className={buttonVariants({ variant: "brand", size: "lg", className: "mt-6" })}>
        {dict.marketing.finalCta}
      </Link>
    </div>
  );
}
