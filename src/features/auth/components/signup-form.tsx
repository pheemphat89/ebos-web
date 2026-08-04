"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { signupAction, type SignupFormState } from "../actions/signup.action";
import type { Dictionary } from "@/lib/i18n/dictionary";

const initialState: SignupFormState = { error: null, checkEmail: false };

export function SignupForm({ dict }: { dict: Dictionary }) {
  const [state, formAction] = useActionState(signupAction, initialState);

  if (state.checkEmail) {
    return (
      <p className="rounded-[var(--radius-sm)] bg-[var(--color-success-subtle)] px-3 py-3 text-center text-sm text-[var(--color-success)]">
        {dict.signup.checkEmail}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-semibold text-[var(--color-ink)]">
          {dict.signup.email}
        </label>
        <Input id="email" name="email" type="email" placeholder="you@yourcompany.com" required />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-semibold text-[var(--color-ink)]">
          {dict.signup.password}
        </label>
        <Input id="password" name="password" type="password" placeholder={dict.signup.passwordHint} required minLength={6} />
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
      {pending ? dict.signup.submitting : dict.signup.submit}
    </Button>
  );
}
