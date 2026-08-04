import Link from "next/link";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { moduleHref } from "@/domain/plans/module-routes";
import type { ModuleViewModel } from "../services/dashboard.service";

interface ModuleGridProps {
  modules: ModuleViewModel[];
}

export function ModuleGrid({ modules }: ModuleGridProps) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
      {modules.map((mod) => (
        <ModuleTile key={mod.id} module={mod} />
      ))}
    </div>
  );
}

function ModuleTile({ module: mod }: { module: ModuleViewModel }) {
  const body = (
    <Card
      className={cn(
        "relative flex flex-col items-center gap-2 p-3 text-center transition-colors",
        mod.unlocked ? "hover:border-[var(--color-brand)]" : "opacity-50"
      )}
    >
      {!mod.unlocked && mod.unlocksOnPlan && (
        <Badge variant="warning" className="absolute -top-2 right-1">
          {mod.unlocksOnPlan.toUpperCase()}
        </Badge>
      )}
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-brand-subtle)]">
        {mod.unlocked ? (
          <div className="h-3.5 w-3.5 rounded-sm bg-[var(--color-warning)]" />
        ) : (
          <Lock className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" />
        )}
      </div>
      <div className="text-[11px] font-medium text-[var(--color-ink)]">{mod.label}</div>
    </Card>
  );

  if (!mod.unlocked) {
    // Locked tiles lead to the plan switcher rather than being dead ends.
    return (
      <Link
        href={"/settings#plan" as never}
        className="block"
        title={`Included in the ${mod.unlocksOnPlan} plan — click to change plan`}
      >
        {body}
      </Link>
    );
  }

  return (
    <Link href={moduleHref(mod.id) as never} className="block">
      {body}
    </Link>
  );
}
