import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Dictionary } from "@/lib/i18n/dictionary";

interface TopBarProps {
  companyName: string;
  planName: string;
  userInitial: string;
  dict: Dictionary;
}

export function TopBar({ companyName, planName, userInitial, dict }: TopBarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-[var(--color-border)] px-6">
      <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
        {companyName}
        <Badge variant="brand">{planName.toUpperCase()}</Badge>
      </div>
      <Link
        href="/settings"
        title={dict.topbar.settings}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-ink)] font-[var(--font-display)] text-xs font-semibold text-white transition-opacity hover:opacity-80"
      >
        {userInitial}
      </Link>
    </header>
  );
}
