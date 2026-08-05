"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { parseCsv } from "@/lib/csv";
import { importSalesAction } from "../actions/sales.actions";
import { idleSalesImport } from "../actions/state";
import { SALES_ATTRS, requiredSalesAttrs } from "../types/sales-attrs";
import type { Lang } from "@/lib/i18n";

/**
 * CSV upload for sales records.
 *
 * The header check runs in the browser so a wrong template is caught
 * while the spreadsheet is still open. It is a convenience only — the
 * server action re-validates every row, every SKU and every address,
 * because anything checked only on the client is not checked.
 */
export function SalesBulkPanel({
  lang,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(importSalesAction, idleSalesImport);
  const [rowCount, setRowCount] = useState<number | null>(null);
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const inspect = (file: File | undefined) => {
    setRowCount(null);
    setOrderCount(null);
    setClientError(null);
    setFileName(file?.name ?? null);
    if (!file) return;

    file.text().then((content) => {
      const parsed = parseCsv(content);
      if ("error" in parsed) {
        setClientError(parsed.error);
        return;
      }
      const missing = requiredSalesAttrs().filter((a) => !parsed.headers.includes(a.key));
      if (missing.length > 0) {
        setClientError(
          th
            ? `แถวหัวตารางขาดคอลัมน์ที่จำเป็น: ${missing.map((m) => m.key).join(", ")}`
            : `Header row is missing required column${missing.length === 1 ? "" : "s"}: ${missing.map((m) => m.key).join(", ")}`
        );
        return;
      }
      setRowCount(parsed.records.length);
      setOrderCount(new Set(parsed.records.map((r) => (r.order_no ?? "").toUpperCase())).size);
    });
  };

  // Two different reasons the button can be off, and they need different
  // actions from the user: fix the database, or pick a file. One generic
  // "disabled" tells them neither.
  const importReason = disabled
    ? disabledReason
    : rowCount === null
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
        {th ? "นำเข้ารายการขาย (CSV)" : "Import sales records (CSV)"}
      </h3>
      <p className="text-xs mt-0.5 mb-4" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? `ไฟล์ต้นแบบมี ${SALES_ATTRS.length} คอลัมน์ สร้างจากรายการแอตทริบิวต์จริง หนึ่งออเดอร์ = หนึ่งแถวต่อสินค้าหนึ่งรายการ โดยใส่ข้อมูลระดับออเดอร์เฉพาะแถวแรก`
          : `The template's ${SALES_ATTRS.length} columns come from the live attribute list. One row per line item; order-level columns go on the first row of each order only.`}
      </p>

      <form action={formAction} className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <a
            href="/execution/sales/template"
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
              count={orderCount ?? 0}
              disabled={disabled || rowCount === null}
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

        {rowCount !== null && (
          <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            {th
              ? `พบ ${rowCount} แถว รวมเป็น ${orderCount} ออเดอร์`
              : `${rowCount} row${rowCount === 1 ? "" : "s"} making up ${orderCount} order${orderCount === 1 ? "" : "s"}`}
          </p>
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
            {th
              ? `นำเข้า ${state.orders} ออเดอร์ ${state.lines} รายการแล้ว`
              : `Imported ${state.orders} order${state.orders === 1 ? "" : "s"} with ${state.lines} line${state.lines === 1 ? "" : "s"}.`}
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
          ? `นำเข้า ${count} ออเดอร์`
          : `Import ${count} order${count === 1 ? "" : "s"}`}
    </button>
  );
}
