"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/shared/Button";
import { signInAction, type AuthState } from "../actions/auth.actions";
import type { Lang } from "@/lib/i18n";

const initialState: AuthState = { error: null };

export function LoginForm({ lang }: { lang: Lang }) {
  const th = lang === "th";
  const [state, formAction] = useActionState(signInAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-xs font-medium text-[var(--color-ink)]">
          {th ? "อีเมล" : "Email"}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@yourcompany.com"
          className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-xs font-medium text-[var(--color-ink)]">
          {th ? "รหัสผ่าน" : "Password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-ink)]"
        />
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-md)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      <SubmitButton lang={lang} />
    </form>
  );
}

function SubmitButton({ lang }: { lang: Lang }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <Button type="submit" disabled={pending} className="mt-1 w-full">
      {pending ? (th ? "กำลังเข้าสู่ระบบ…" : "Signing in…") : th ? "เข้าสู่ระบบ" : "Sign in"}
    </Button>
  );
}
