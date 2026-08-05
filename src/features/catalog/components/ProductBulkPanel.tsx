"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { parseCsv } from "@/lib/csv";
import { PRODUCT_ATTRS, requiredProductAttrs } from "../types/product-attrs";
import { importProductsAction } from "../actions/catalog.actions";
import { idleImport } from "../actions/state";
import type { LookupRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

/**
 * Bulk create and export.
 *
 * The file is parsed and header-checked in the browser first, so a
 * mistyped column is caught while the user still has the spreadsheet
 * open. That check is a convenience, not the guard — the server action
 * re-validates every row, because anything validated only on the client
 * is not validated.
 */
export function ProductBulkPanel({
  lang,
  categories,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  categories: LookupRow[];
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(importProductsAction, idleImport);

  const [preview, setPreview] = useState<Record<string, string>[] | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [category, setCategory] = useState("");

  const inspect = (file: File | undefined) => {
    setPreview(null);
    setClientError(null);
    setFileName(file?.name ?? null);
    if (!file) return;

    file.text().then((textContent) => {
      const parsed = parseCsv(textContent);
      if ("error" in parsed) {
        setClientError(parsed.error);
        return;
      }
      const missing = requiredProductAttrs().filter((a) => !parsed.headers.includes(a.key));
      if (missing.length > 0) {
        const names = missing.map((m) => m.key).join(", ");
        setClientError(
          th
            ? `แถวหัวตารางขาดคอลัมน์ที่จำเป็น: ${names}`
            : `Header row is missing required column${missing.length === 1 ? "" : "s"}: ${names}`
        );
        return;
      }
      setPreview(parsed.records);
    });
  };

  const previewCols = PRODUCT_ATTRS.slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section
        className="rounded-xl border p-5"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "นำเข้าหลายรายการ (CSV)" : "Bulk import from CSV"}
        </h3>
        <p className="text-xs mt-0.5 mb-3" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "ไฟล์ต้นแบบสร้างจากรายการแอตทริบิวต์จริง เพิ่มฟิลด์เมื่อใด ไฟล์ต้นแบบเปลี่ยนตามทันที"
            : "The template is generated from the live attribute list — add a field and the template follows."}
        </p>

        <a
          href="/execution/product/template"
          download
          className="inline-block text-xs font-medium px-3 py-1.5 rounded-lg mb-3"
          style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
        >
          {th ? "⤓ ดาวน์โหลดไฟล์ต้นแบบ" : "⤓ Download template"}
        </a>

        <form action={formAction} className="space-y-3">
          <input
            name="file"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => inspect(e.target.files?.[0])}
            className="block w-full text-xs"
            style={{ color: "var(--muted-foreground)" }}
          />

          {clientError && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              {clientError}
            </p>
          )}

          {preview && (
            <>
              <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                {th
                  ? `พบ ${preview.length} แถวใน ${fileName}${preview.length > 5 ? " แสดง 5 แถวแรก" : ""}`
                  : `${preview.length} row${preview.length === 1 ? "" : "s"} in ${fileName}${preview.length > 5 ? ", showing first 5" : ""}`}
              </p>
              <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--border)" }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ backgroundColor: "var(--muted)" }}>
                      {previewCols.map((a) => (
                        <th
                          key={a.key}
                          className="text-left px-2 py-1.5 font-semibold whitespace-nowrap"
                          style={{ color: "var(--muted-foreground)" }}
                        >
                          {th ? a.labelTh : a.labelEn}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 5).map((r, i) => (
                      <tr key={i} className="border-t" style={{ borderColor: "var(--border)" }}>
                        {previewCols.map((a) => (
                          <td key={a.key} className="px-2 py-1.5 whitespace-nowrap" style={{ color: "var(--foreground)" }}>
                            {r[a.key] || (a.required ? (th ? "⚠ ไม่มีข้อมูล" : "⚠ missing") : "—")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {state.errors.length > 0 && (
            <div className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              <p className="font-semibold mb-1">
                {th ? "ไม่ได้นำเข้าเลย — แก้ไขแล้วอัปโหลดใหม่" : "Nothing was imported — fix these and upload again"}
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {state.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {state.ok && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
              {th ? `นำเข้า ${state.inserted} รายการแล้ว` : `Imported ${state.inserted} product${state.inserted === 1 ? "" : "s"}.`}
            </p>
          )}

          <ImportButton
            lang={lang}
            count={preview?.length ?? 0}
            disabled={disabled || !preview}
            reason={
              disabled
                ? disabledReason
                : !preview
                  ? th
                    ? "เลือกไฟล์ CSV ก่อน"
                    : "Choose a CSV file first."
                  : undefined
            }
          />
        </form>
      </section>

      <section
        className="rounded-xl border p-5"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "ส่งออกสินค้า" : "Export products"}
        </h3>
        <p className="text-xs mt-0.5 mb-3" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "คอลัมน์ตรงกับไฟล์ต้นแบบ ส่งออก แก้ไข แล้วอัปโหลดกลับได้เลย"
            : "Columns match the template, so you can export, edit and upload it straight back."}
        </p>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[12rem] flex-1">
            <label
              htmlFor="export-category"
              className="block text-xs mb-1 font-medium"
              style={{ color: "var(--muted-foreground)" }}
            >
              {th ? "หมวดหมู่" : "Category"}
            </label>
            <select
              id="export-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{
                backgroundColor: "var(--muted)",
                borderColor: "var(--border)",
                color: "var(--foreground)",
              }}
            >
              <option value="">{th ? "ทุกหมวดหมู่" : "All categories"}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {th ? c.name_th : c.name_en}
                </option>
              ))}
            </select>
          </div>

          <a
            href={`/execution/product/export${category ? `?category=${encodeURIComponent(category)}` : ""}`}
            download
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={
              disabled
                ? { backgroundColor: "var(--muted)", color: "var(--muted-foreground)", pointerEvents: "none", opacity: 0.5 }
                : { backgroundColor: "#eff6ff", color: "var(--primary)" }
            }
          >
            {th ? "⤓ ส่งออก CSV" : "⤓ Export CSV"}
          </a>
        </div>
      </section>
    </div>
  );
}

function ImportButton({
  lang,
  count,
  disabled,
  reason,
}: {
  lang: Lang;
  count: number;
  disabled?: boolean;
  reason?: string;
}) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="submit"
        disabled={pending || disabled}
        title={reason}
        className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: "var(--primary)" }}
      >
        {pending
          ? th
            ? "กำลังนำเข้า…"
            : "Importing…"
          : th
            ? `นำเข้า ${count} รายการ`
            : `Import ${count} product${count === 1 ? "" : "s"}`}
      </button>
      {disabled && reason && (
        <span className="text-xs" style={{ color: "#b45309" }}>
          {reason}
        </span>
      )}
    </div>
  );
}
