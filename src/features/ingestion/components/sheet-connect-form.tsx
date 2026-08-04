"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { connectSheetAction, type SheetFormState } from "../actions/sheet.actions";
import type { Locale } from "@/lib/i18n/dictionary";

const initialState: SheetFormState = { error: null, message: null };

export function SheetConnectForm({ locale }: { locale: Locale }) {
  const t = locale === "th";
  const [state, formAction] = useActionState(connectSheetAction, initialState);

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-sm font-semibold text-[var(--color-ink)]">
        {t ? "เชื่อมต่อ Google Sheet" : "Connect a Google Sheet"}
      </h2>
      <p className="mb-4 text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {t
          ? "ใน Google Sheets เลือก ไฟล์ → แชร์ → เผยแพร่ไปยังเว็บ เลือกแท็บที่ต้องการ เลือกรูปแบบ Comma-separated values (.csv) แล้วคัดลอกลิงก์มาวางที่นี่ คอลัมน์ต้องตรงกับไฟล์ต้นแบบของการนำเข้าการขาย"
          : "In Google Sheets choose File → Share → Publish to web, pick the tab, select Comma-separated values (.csv), then paste the link here. Columns must match the sales import template."}
      </p>

      <form action={formAction} className="flex flex-col gap-3">
        <div>
          <label htmlFor="name" className="mb-1 block text-xs font-semibold text-[var(--color-ink)]">
            {t ? "ชื่อการเชื่อมต่อ" : "Connection name"}
          </label>
          <input
            id="name"
            name="name"
            required
            placeholder={t ? "เช่น ยอดขายหน้าร้าน 2026" : "e.g. Storefront sales 2026"}
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
          />
        </div>
        <div>
          <label htmlFor="csv_url" className="mb-1 block text-xs font-semibold text-[var(--color-ink)]">
            {t ? "ลิงก์ CSV ที่เผยแพร่" : "Published CSV link"}
          </label>
          <input
            id="csv_url"
            name="csv_url"
            required
            inputMode="url"
            placeholder="https://docs.google.com/spreadsheets/d/e/…/pub?output=csv"
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 font-[var(--font-mono)] text-xs text-[var(--color-ink)]"
          />
        </div>

        {state.error && (
          <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
            {state.error}
          </p>
        )}
        {state.message && (
          <p className="rounded-[var(--radius-sm)] px-3 py-2 text-xs text-[var(--color-success)]">{state.message}</p>
        )}

        <SubmitButton locale={locale} />
      </form>

      <p className="mt-4 border-t border-[var(--color-border)] pt-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {t
          ? "⚠ การเผยแพร่ชีตทำให้ทุกคนที่มีลิงก์อ่านได้ หากชีตมีข้อมูลส่วนบุคคลของลูกค้า แนะนำให้ส่งออกเป็นไฟล์แล้วใช้การอัปโหลด CSV แทน"
          : "⚠ Publishing a sheet makes it readable by anyone with the link. If the sheet holds personal customer data, export it and use CSV upload instead."}
      </p>
    </Card>
  );
}

function SubmitButton({ locale }: { locale: Locale }) {
  const { pending } = useFormStatus();
  const t = locale === "th";
  return (
    <Button type="submit" variant="brand" disabled={pending} className="self-start">
      {pending ? (t ? "กำลังตรวจสอบ…" : "Checking…") : t ? "เชื่อมต่อชีต" : "Connect sheet"}
    </Button>
  );
}
