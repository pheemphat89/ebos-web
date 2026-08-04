"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { loginAction, type LoginFormState } from "../actions/login.action";
import type { Dictionary } from "@/lib/i18n/dictionary";

const initialState: LoginFormState = { error: null };

/**
 * "use client" is required here — and only here — because this is the
 * one piece of the login screen that needs interactivity (form state,
 * pending UI). Everything around it (page.tsx) stays a Server Component,
 * which is why `dict` arrives as a prop instead of this component calling
 * getDictionary() itself (that's server-only, reads a cookie).
 */
export function LoginForm({ dict }: { dict: Dictionary }) {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-semibold text-[var(--color-ink)]">
          {dict.login.email}
        </label>
        <Input id="email" name="email" type="email" placeholder="you@yourcompany.com" required />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-semibold text-[var(--color-ink)]">
          {dict.login.password}
        </label>
        <Input id="password" name="password" type="password" placeholder="••••••••" required />
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      <SubmitButton dict={dict} />
    </form>
  );
}

function SubmitButton({ dict }: { dict: Dictionary }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="brand" className="w-full" disabled={pending}>
      {pending ? dict.login.loggingIn : dict.login.logIn}
    </Button>
  );
}
