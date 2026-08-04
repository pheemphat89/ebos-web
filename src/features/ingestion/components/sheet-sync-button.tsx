"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { syncSheetAction, deleteConnectionAction, type SheetFormState } from "../actions/sheet.actions";
import type { Locale } from "@/lib/i18n/dictionary";

const initialState: SheetFormState = { error: null, message: null };

export function SheetSyncButton({ connectionId, locale }: { connectionId: string; locale: Locale }) {
  const t = locale === "th";
  const [state, formAction] = useActionState(syncSheetAction.bind(null, connectionId), initialState);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <form action={formAction}>
          <SyncButton locale={locale} />
        </form>
        <form action={deleteConnectionAction.bind(null, connectionId)}>
          <Button type="submit" variant="outline">
            {t ? "ลบ" : "Remove"}
          </Button>
        </form>
      </div>
      {state.error && <p className="text-xs text-[var(--color-danger)]">{state.error}</p>}
      {state.message && <p className="text-xs text-[var(--color-success)]">{state.message}</p>}
    </div>
  );
}

function SyncButton({ locale }: { locale: Locale }) {
  const { pending } = useFormStatus();
  const t = locale === "th";
  return (
    <Button type="submit" variant="brand" disabled={pending}>
      {pending ? (t ? "กำลังซิงก์…" : "Syncing…") : t ? "ซิงก์ตอนนี้" : "Sync now"}
    </Button>
  );
}
