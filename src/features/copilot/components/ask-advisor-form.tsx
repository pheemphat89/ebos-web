"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { askAdvisorAction, type AskState } from "../actions/copilot.actions";
import type { Locale } from "@/lib/i18n/dictionary";

const initialState: AskState = { answer: null, question: null, error: null };

export function AskAdvisorForm({ agentId, agentLabel, locale }: { agentId: string; agentLabel: string; locale: Locale }) {
  const action = askAdvisorAction.bind(null, agentId);
  const [state, formAction] = useActionState(action, initialState);
  const t = locale === "th";

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} className="flex gap-2">
        <Input
          name="question"
          placeholder={t ? `ถามที่ปรึกษา ${agentLabel}…` : `Ask the ${agentLabel} a question…`}
          maxLength={500}
          required
          className="flex-1"
        />
        <SubmitButton locale={locale} />
      </form>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      {state.answer && (
        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-[var(--color-ink-muted)]">
            {t ? "คุณถามว่า:" : "You asked:"} {state.question}
          </div>
          <p className="text-sm leading-relaxed text-[var(--color-ink)]">{state.answer}</p>
        </Card>
      )}
    </div>
  );
}

function SubmitButton({ locale }: { locale: Locale }) {
  const { pending } = useFormStatus();
  const t = locale === "th";
  return (
    <Button type="submit" variant="brand" disabled={pending}>
      {pending ? (t ? "กำลังถาม…" : "Asking…") : t ? "ถาม" : "Ask"}
    </Button>
  );
}
