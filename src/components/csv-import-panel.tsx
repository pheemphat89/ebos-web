"use client";

import { useState, useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { parseCsv } from "@/lib/csv";
import type { Locale } from "@/lib/i18n/dictionary";

export interface CsvColumn {
  key: string;
  label: string;
  required?: boolean;
}

export interface CsvImportState {
  error: string | null;
  imported: number | null;
  /** Non-fatal note shown alongside a successful import (e.g. totals that did not reconcile). */
  warning?: string | null;
}

interface CsvImportPanelProps {
  title: string;
  description: string;
  columns: CsvColumn[];
  action: (prev: CsvImportState, formData: FormData) => Promise<CsvImportState>;
  /** Href of a route serving a downloadable header+example template CSV. */
  templateHref?: string;
  locale?: Locale;
}

const initialState: CsvImportState = { error: null, imported: null };

/**
 * Shared upload → preview → import flow for every entity that supports
 * CSV import (products, suppliers, cost entries, sales, purchasing,
 * inventory). The entity-specific parts — expected columns and the server
 * action that validates and writes — come in as props; parsing and
 * preview UI live here once.
 */
export function CsvImportPanel({ title, description, columns, action, templateHref, locale = "th" }: CsvImportPanelProps) {
  const t = locale === "th";
  const [rows, setRows] = useState<Record<string, string>[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [state, formAction] = useActionState(action, initialState);

  const handleFile = (file: File | undefined) => {
    setRows(null);
    setParseError(null);
    setFileName(file?.name ?? null);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = parseCsv(String(reader.result ?? ""));
      if ("error" in result) {
        setParseError(result.error);
        return;
      }

      const missing = columns.filter((c) => c.required && !result.headers.includes(c.key));
      if (missing.length > 0) {
        const names = missing.map((c) => c.key).join(", ");
        setParseError(
          t
            ? `แถวหัวตารางขาดคอลัมน์ที่จำเป็น: ${names} — พบคอลัมน์: ${result.headers.join(", ")}`
            : `Header row is missing required column${missing.length === 1 ? "" : "s"}: ${names}. Found: ${result.headers.join(", ")}`
        );
        return;
      }

      setRows(
        result.records.map((record) => {
          const row: Record<string, string> = {};
          for (const col of columns) row[col.key] = record[col.key] ?? "";
          return row;
        })
      );
    };
    reader.readAsText(file);
  };

  if (state.imported !== null && !state.error) {
    return (
      <Card className="p-5">
        <p className="text-sm text-[var(--color-success)]">
          {t
            ? `นำเข้า ${state.imported} แถว จาก ${fileName} เรียบร้อยแล้ว`
            : `Imported ${state.imported} row${state.imported === 1 ? "" : "s"} from ${fileName}.`}
        </p>
        {state.warning && (
          <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
            {state.warning}
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-sm font-semibold text-[var(--color-ink)]">{title}</h2>
      <p className="mb-4 text-xs text-[var(--color-ink-muted)]">
        {description} {t ? "คอลัมน์:" : "Columns:"}{" "}
        <span className="font-[var(--font-mono)]">{columns.map((c) => c.key).join(", ")}</span> —{" "}
        {t ? (
          <>
            ต้องมี{" "}
            {columns
              .filter((c) => c.required)
              .map((c) => c.key)
              .join(" และ ")}{" "}
            ที่เหลือไม่บังคับ
          </>
        ) : (
          <>
            {columns
              .filter((c) => c.required)
              .map((c) => c.key)
              .join(" and ")}{" "}
            required, the rest optional.
          </>
        )}
      </p>

      {templateHref && (
        <a
          href={templateHref}
          download
          className="mb-4 inline-block text-xs font-semibold text-[var(--color-warning)] hover:underline"
        >
          {t ? "⬇ ดาวน์โหลดไฟล์ต้นแบบ CSV" : "⬇ Download template CSV"}
        </a>
      )}

      <input
        type="file"
        accept=".csv,text/csv"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="mb-4 block text-sm text-[var(--color-ink-muted)] file:mr-3 file:rounded-[var(--radius-sm)] file:border file:border-[var(--color-border)] file:bg-[var(--color-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--color-ink)]"
      />

      {parseError && (
        <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {parseError}
        </p>
      )}

      {rows && (
        <>
          <p className="mb-2 text-xs text-[var(--color-ink-muted)]">
            {t
              ? `ตัวอย่าง — พบ ${rows.length} แถว${rows.length > 5 ? " แสดง 5 แถวแรก" : ""}:`
              : `Preview — ${rows.length} row${rows.length === 1 ? "" : "s"} found${rows.length > 5 ? ", showing first 5" : ""}:`}
          </p>
          <div className="mb-4">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((col) => (
                    <TableHead key={col.key}>{col.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 5).map((row, i) => (
                  <TableRow key={i}>
                    {columns.map((col) => (
                      <TableCell key={col.key} className="text-xs">
                        {row[col.key] || (col.required ? (t ? "⚠ ไม่มีข้อมูล" : "⚠ missing") : "—")}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <form action={formAction}>
            <input type="hidden" name="rows" value={JSON.stringify(rows)} />
            {state.error && (
              <p className="mb-3 rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
                {state.error}
              </p>
            )}
            <ImportButton count={rows.length} locale={locale} />
          </form>
        </>
      )}
    </Card>
  );
}

function ImportButton({ count, locale }: { count: number; locale: Locale }) {
  const { pending } = useFormStatus();
  const t = locale === "th";
  return (
    <Button type="submit" variant="brand" disabled={pending}>
      {pending
        ? t
          ? "กำลังนำเข้า…"
          : "Importing…"
        : t
          ? `นำเข้า ${count} แถว`
          : `Import ${count} row${count === 1 ? "" : "s"}`}
    </Button>
  );
}
