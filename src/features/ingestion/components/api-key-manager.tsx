"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createApiKeyAction, revokeApiKeyAction, type ApiKeyFormState } from "../actions/api-key.actions";
import type { Locale } from "@/lib/i18n/dictionary";

const initialState: ApiKeyFormState = { error: null, plaintext: null };

export interface ApiKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export function ApiKeyManager({ keys, locale }: { keys: ApiKeySummary[]; locale: Locale }) {
  const t = locale === "th";
  const [state, formAction] = useActionState(createApiKeyAction, initialState);

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-sm font-semibold text-[var(--color-ink)]">{t ? "คีย์ API" : "API keys"}</h2>
      <p className="mb-4 text-xs text-[var(--color-ink-muted)]">
        {t
          ? "สร้างคีย์แยกต่อระบบที่เชื่อมต่อ เพื่อให้เพิกถอนได้ทีละระบบโดยไม่กระทบตัวอื่น"
          : "Create one key per connected system so you can revoke a single integration without breaking the rest."}
      </p>

      {state.plaintext && (
        <div className="mb-4 rounded-[var(--radius-sm)] border border-[var(--color-brand)] bg-[var(--color-brand-subtle)] p-3">
          <p className="mb-2 text-xs font-semibold text-[var(--color-ink)]">
            {t
              ? "คัดลอกคีย์นี้ตอนนี้ — ระบบจะไม่แสดงอีก"
              : "Copy this key now — it is never shown again."}
          </p>
          <code className="block break-all font-[var(--font-mono)] text-xs text-[var(--color-ink)]">
            {state.plaintext}
          </code>
        </div>
      )}

      <form action={formAction} className="mb-5 flex flex-wrap items-end gap-2">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="key-name" className="mb-1 block text-xs font-semibold text-[var(--color-ink)]">
            {t ? "ชื่อคีย์" : "Key name"}
          </label>
          <input
            id="key-name"
            name="name"
            required
            placeholder={t ? "เช่น POS หน้าร้าน" : "e.g. Storefront POS"}
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
          />
        </div>
        <CreateButton locale={locale} />
      </form>

      {state.error && (
        <p className="mb-3 rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      {keys.length === 0 ? (
        <p className="text-sm text-[var(--color-ink-muted)]">{t ? "ยังไม่มีคีย์" : "No keys yet."}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {keys.map((k) => (
            <li
              key={k.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] p-3"
            >
              <div>
                <div className="text-sm font-medium text-[var(--color-ink)]">{k.name}</div>
                <div className="font-[var(--font-mono)] text-[11px] text-[var(--color-ink-muted)]">
                  {k.keyPrefix}…{" · "}
                  {k.lastUsedAt
                    ? t
                      ? `ใช้ล่าสุด ${new Date(k.lastUsedAt).toLocaleDateString("th-TH")}`
                      : `last used ${new Date(k.lastUsedAt).toLocaleDateString("en-GB")}`
                    : t
                      ? "ยังไม่เคยใช้"
                      : "never used"}
                </div>
              </div>
              <form action={revokeApiKeyAction.bind(null, k.id)}>
                <Button type="submit" variant="outline">
                  {t ? "เพิกถอน" : "Revoke"}
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function CreateButton({ locale }: { locale: Locale }) {
  const { pending } = useFormStatus();
  const t = locale === "th";
  return (
    <Button type="submit" variant="brand" disabled={pending}>
      {pending ? (t ? "กำลังสร้าง…" : "Creating…") : t ? "สร้างคีย์" : "Create key"}
    </Button>
  );
}
