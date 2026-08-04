"use client";

import { useFormStatus } from "react-dom";
import { setRoleAction } from "@/lib/role-action";
import { ROLES, ROLE_LABELS, type Role } from "@/config/roles";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * One form per role rather than a select: a submit button carries the
 * value directly, so the action needs no client state and works before
 * hydration.
 */
export function RoleSwitcher({ current, lang }: { current: Role; lang: Lang }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ROLES.map((role) => (
        <form key={role} action={setRoleAction}>
          <input type="hidden" name="role" value={role} />
          <RoleButton active={role === current} label={ROLE_LABELS[role][lang]} />
        </form>
      ))}
    </div>
  );
}

function RoleButton({ active, label }: { active: boolean; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || active}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
          : "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
        pending && "opacity-50"
      )}
    >
      {label}
    </button>
  );
}
