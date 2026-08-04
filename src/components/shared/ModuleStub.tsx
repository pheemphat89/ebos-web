import { Database } from "lucide-react";
import { Card } from "./Card";
import type { Lang } from "@/lib/i18n";

/**
 * Placeholder for a route that exists in navigation but has no feature
 * behind it yet.
 *
 * States plainly what is missing rather than showing an empty chart or
 * mock figures. On a business tool, a fabricated number is not a harmless
 * placeholder — it is a number someone will act on.
 */
export function ModuleStub({
  lang,
  needsEn,
  needsTh,
}: {
  lang: Lang;
  /** What specifically has to exist before this screen can show anything real. */
  needsEn: string;
  needsTh: string;
}) {
  const th = lang === "th";
  return (
    <Card className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)]">
        <Database className="h-5 w-5 text-[var(--color-ink-subtle)]" />
      </div>
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">
        {th ? "ยังไม่มีข้อมูลสำหรับหน้านี้" : "Nothing to show here yet"}
      </h3>
      <p className="max-w-md text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {th ? needsTh : needsEn}
      </p>
    </Card>
  );
}
