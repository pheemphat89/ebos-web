"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { createClient } from "@/lib/supabase/server";
import { ingestSalesRows, recordIngestionRun } from "../services/sales-ingest.service";
import type { FlatSalesRow } from "@/domain/ingestion/sales-record.parse";

// Re-exported from the shared panel so the action and the UI can never
// drift on the shape they exchange.
export type { CsvImportState } from "@/components/csv-import-panel";
import type { CsvImportState } from "@/components/csv-import-panel";

const MAX_ROWS = 5000;

function parseRows(formData: FormData): { rows: Record<string, string>[] } | { error: string } {
  const raw = String(formData.get("rows") ?? "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "Could not read the uploaded rows." };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return { error: "No rows to import." };
  if (parsed.length > MAX_ROWS) return { error: `Import is limited to ${MAX_ROWS.toLocaleString()} rows at a time.` };
  return { rows: parsed as Record<string, string>[] };
}

/**
 * CSV upload path for sales records. Shares ingestSalesRows with the
 * Google Sheets sync and the inbound API, so all three validate, group and
 * de-duplicate identically — only the transport differs.
 */
export async function importSalesRecordsAction(
  _prev: CsvImportState,
  formData: FormData
): Promise<CsvImportState> {
  const parsed = parseRows(formData);
  if ("error" in parsed) return { error: parsed.error, imported: null };

  const { companyId } = await requireCompanySession();
  const supabase = await createClient();

  try {
    const summary = await ingestSalesRows(supabase, companyId, parsed.rows as FlatSalesRow[]);

    if (summary.errors.length > 0) {
      const preview = summary.errors
        .slice(0, 5)
        .map((e) => `Row ${e.row}: ${e.message}`)
        .join(" ");
      await recordIngestionRun(supabase, companyId, {
        stream: "sales_record",
        method: "csv",
        rowsReceived: summary.rowsReceived,
        rowsImported: 0,
        rowsFailed: summary.failed,
        error: preview,
      });
      return {
        error: `${summary.errors.length} row${summary.errors.length === 1 ? "" : "s"} could not be read — nothing was imported. ${preview}`,
        imported: null,
      };
    }

    await recordIngestionRun(supabase, companyId, {
      stream: "sales_record",
      method: "csv",
      rowsReceived: summary.rowsReceived,
      rowsImported: summary.imported,
      rowsFailed: 0,
      error: summary.warnings.length > 0 ? summary.warnings.slice(0, 3).join(" ") : null,
    });

    revalidatePath("/sales");
    revalidatePath("/inventory");
    return {
      error: null,
      imported: summary.imported,
      warning:
        summary.warnings.length > 0
          ? `${summary.warnings.length} order(s) imported with a Grand Total that does not match their lines — a discount or charge column may be missing. ${summary.warnings.slice(0, 3).join(" ")}`
          : summary.skipped > 0
            ? `${summary.skipped} order(s) were already present and were skipped.`
            : null,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Import failed.";
    await recordIngestionRun(supabase, companyId, {
      stream: "sales_record",
      method: "csv",
      rowsReceived: parsed.rows.length,
      rowsImported: 0,
      rowsFailed: parsed.rows.length,
      error: message,
    });
    return { error: message, imported: null };
  }
}
