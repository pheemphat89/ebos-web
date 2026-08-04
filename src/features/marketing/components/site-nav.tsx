import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n/dictionary";

export function SiteNav({ dict }: { dict: Dictionary }) {
  return (
    <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <div className="flex items-center gap-2">
        <div className="h-7 w-7 rounded-md bg-[var(--color-brand)]" />
        <span className="font-[var(--font-display)] text-base font-semibold text-white">{dict.marketing.brand}</span>
      </div>

      <div className="hidden items-center gap-8 text-[13.5px] font-medium text-[var(--color-ink-muted)] md:flex">
        <Link href="#how" className="hover:text-white">{dict.marketing.navHow}</Link>
        <Link href="#board" className="hover:text-white">{dict.marketing.navBoard}</Link>
        <Link href="#modules" className="hover:text-white">{dict.marketing.navModules}</Link>
        <Link href="#pricing" className="hover:text-white">{dict.marketing.navPricing}</Link>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-white hover:bg-white/10")}>
          {dict.marketing.logIn}
        </Link>
        <Link href="/signup" className={buttonVariants({ variant: "brand", size: "sm" })}>
          {dict.marketing.startFree}
        </Link>
      </div>
    </nav>
  );
}
