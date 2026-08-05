"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { parseCsv } from "@/lib/csv";
import { PRODUCT_ATTRS, requiredProductAttrs } from "../types/product-attrs";
import { importProductsAction } from "../actions/catalog.actions";
import { idleImport } from "../actions/state";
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
  disabled,
  disabledReason,
}: {
  lang: Lang;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(importProductsAction, idleImport);

  const [preview, setPreview] = useState<Record<string, string>[] | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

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

  // Two different reasons the button can be off, and they need different
  // actions from the user: fix the database, or pick a file. One generic
  // "disabled" tells them neither.
  const importReason = disabled
    ? disabledReason
    : !preview
      ? th
        ? "เลือกไฟล์ CSV ก่อน"
        : "Choose a CSV file first."
      : undefined;

  return (
    <section
        className="rounded-xl border p-5"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "นำเข้าหลายรายการ (CSV)" : "Bulk import from CSV"}
        </h3>
        <p className="text-xs mt-0.5 mb-4" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "ไฟล์ต้นแบบสร้างจากรายการแอตทริบิวต์จริง เพิ่มฟิลด์เมื่อใด ไฟล์ต้นแบบเปลี่ยนตามทันที"
            : "The template is generated from the live attribute list — add a field and the template follows."}
        </p>

        <form action={formAction} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <a
              href="/execution/product/template"
              download
              className="inline-block text-xs font-medium px-3 py-1.5 rounded-lg"
              style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
            >
              {th ? "⤓ ดาวน์โหลดไฟล์ต้นแบบ" : "⤓ Download template"}
            </a>

            {/* File picker and the button that acts on it sit together on the
                right, so the thing you press is next to the thing you picked.
                The native input is replaced by a label because the browser's
                own control cannot be styled and reads as page furniture
                rather than something to press. */}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <label
                className="cursor-pointer inline-flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border max-w-[16rem]"
                style={{
                  backgroundColor: "var(--muted)",
                  borderColor: "var(--border)",
                  color: "var(--foreground)",
                }}
              >
                <input
                  name="file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => inspect(e.target.files?.[0])}
                  className="sr-only"
                />
                <span>⤒</span>
                <span className="truncate">
                  {fileName ?? (th ? "เลือกไฟล์ CSV" : "Choose CSV file")}
                </span>
              </label>

              <ImportButton
                lang={lang}
                count={preview?.length ?? 0}
                disabled={disabled || !preview}
                reason={importReason}
              />
            </div>
          </div>

          {/* The reason the button is off has to be on the page, not in a
              title attribute: a tooltip needs a mouse, and the person most
              likely to be stuck here is on a phone. */}
          {importReason && (
            <p className="text-xs text-right" style={{ color: "#b45309" }}>
              {importReason}
            </p>
          )}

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
        </form>
      </section>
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
    <button
      type="submit"
      disabled={pending || disabled}
      title={reason}
      className="px-4 py-2 rounded-lg text-sm font-semibold text-white whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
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
  );
}
