"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { Button } from "@/components/shared/Button";
import { PRODUCT_ATTRS, requiredAttrs } from "../types/product";
import type { Lang } from "@/lib/i18n";

/**
 * Manual product entry.
 *
 * Fields are generated from PRODUCT_ATTRS, so the form, the CSV template
 * and the export can never disagree about what a product is.
 *
 * Required fields carry a red asterisk as specified. The legend at the
 * top states what the asterisk means rather than assuming it is
 * universally understood.
 */
export function ProductForm({ lang }: { lang: Lang }) {
  const th = lang === "th";
  const [saved, setSaved] = useState(false);

  const required = requiredAttrs();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{th ? "สร้างสินค้าทีละรายการ" : "Create a single product"}</CardTitle>
        <CardDescription>
          {th ? (
            <>
              ช่องที่มี <span className="text-[var(--color-danger)]">*</span> เป็นช่องบังคับ (
              {required.length} ช่อง)
            </>
          ) : (
            <>
              Fields marked <span className="text-[var(--color-danger)]">*</span> are required (
              {required.length} of {PRODUCT_ATTRS.length})
            </>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // No persistence yet — the products table does not exist.
            // Saying so is better than appearing to save into a void.
            setSaved(true);
          }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {PRODUCT_ATTRS.map((attr) => {
            const label = th ? attr.labelTh : attr.labelEn;
            const help = th ? attr.helpTh : attr.helpEn;
            return (
              <div key={attr.key} className="flex flex-col gap-1">
                <label
                  htmlFor={attr.key}
                  className="text-xs font-medium text-[var(--color-ink)]"
                >
                  {label}
                  {attr.required && <span className="ml-0.5 text-[var(--color-danger)]">*</span>}
                </label>

                {attr.kind === "select" ? (
                  <select
                    id={attr.key}
                    name={attr.key}
                    required={attr.required}
                    defaultValue={attr.options?.[0]}
                    className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-ink)]"
                  >
                    {attr.options?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={attr.key}
                    name={attr.key}
                    required={attr.required}
                    type={attr.kind === "number" ? "number" : attr.kind === "date" ? "date" : "text"}
                    step={attr.kind === "number" ? "0.01" : undefined}
                    placeholder={attr.placeholder}
                    className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
                  />
                )}

                {help && <p className="text-[11px] leading-snug text-[var(--color-ink-muted)]">{help}</p>}
              </div>
            );
          })}

          <div className="sm:col-span-2">
            {saved && (
              <p className="mb-3 rounded-[var(--radius-md)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
                {th
                  ? "ยังบันทึกไม่ได้ — ตาราง products ยังไม่ถูกสร้างในฐานข้อมูล ฟอร์มนี้ตรวจสอบช่องบังคับได้แล้ว แต่ยังไม่มีที่เก็บข้อมูล"
                  : "Not saved — the products table does not exist yet. This form validates required fields, but there is nowhere to write to."}
              </p>
            )}
            <Button type="submit">{th ? "บันทึกสินค้า" : "Save product"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
