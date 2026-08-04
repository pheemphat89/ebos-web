import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "./Card";

/**
 * Shown when a screen has no data to display.
 *
 * Deliberately distinguishes "nothing here yet" from "not built yet":
 * `reason` states plainly why a screen is empty. A dashboard that invents
 * placeholder numbers to look complete is worse than one that says what
 * it is missing, because the fake numbers get acted on.
 */
export function EmptyState({
  icon: Icon,
  title,
  reason,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  reason: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)]">
          <Icon className="h-5 w-5 text-[var(--color-ink-subtle)]" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">{title}</h3>
      <p className="max-w-md text-xs leading-relaxed text-[var(--color-ink-muted)]">{reason}</p>
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}
