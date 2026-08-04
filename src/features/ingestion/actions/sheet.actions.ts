"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { createClient } from "@/lib/supabase/server";
import { fetchSheetRows, validateSheetUrl } from "../services/google-sheet.service";
import { ingestSalesRows, recordIngestionRun } from "../services/sales-ingest.service";
import {
  createConnection,
  deleteConnection,
  getConnection,
  markConnectionSynced,
} from "../services/connection.repository";
import type { FlatSalesRow } from "@/domain/ingestion/sales-record.parse";

export interface SheetFormState {
  error: string | null;
  message: string | null;
}

export async function connectSheetAction(
  _prev: SheetFormState,
  formData: FormData
): Promise<SheetFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const rawUrl = String(formData.get("csv_url") ?? "").trim();

  if (!name) return { error: "Give this connection a name.", message: null };
  if (!rawUrl) return { error: "Paste the published CSV link.", message: null };

  const validated = validateSheetUrl(rawUrl);
  if ("error" in validated) return { error: validated.error, message: null };

  const { companyId } = await requireCompanySession();
  try {
    // Fetch once before saving so a typo surfaces immediately rather than
    // as a silent failure on the first scheduled sync.
    await fetchSheetRows(validated.url);
    await createConnection(companyId, {
      stream: "sales_record",
      method: "google_sheet",
      name,
      config: { csvUrl: validated.url },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not connect that sheet.", message: null };
  }

  revalidatePath("/data-sources/sheets");
  revalidatePath("/data-sources");
  return { error: null, message: `Connected "${name}". Run a sync to import its rows.` };
}

export async function syncSheetAction(
  connectionId: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature matches useActionState's (state, ...) contract after .bind(null, connectionId)
  _prev: SheetFormState
): Promise<SheetFormState> {
  const { companyId } = await requireCompanySession();
  const supabase = await createClient();

  const connection = await getConnection(companyId, connectionId);
  if (!connection) return { error: "That connection no longer exists.", message: null };

  const csvUrl = connection.config.csvUrl;
  if (!csvUrl) return { error: "That connection has no sheet URL saved.", message: null };

  try {
    const rows = await fetchSheetRows(csvUrl);
    const summary = await ingestSalesRows(supabase, companyId, rows as FlatSalesRow[]);

    if (summary.errors.length > 0) {
      const preview = summary.errors
        .slice(0, 3)
        .map((e) => `Row ${e.row}: ${e.message}`)
        .join(" ");
      await markConnectionSynced(companyId, connectionId, preview);
      await recordIngestionRun(supabase, companyId, {
        connectionId,
        stream: "sales_record",
        method: "google_sheet",
        rowsReceived: summary.rowsReceived,
        rowsImported: 0,
        rowsFailed: summary.failed,
        error: preview,
      });
      return { error: `Nothing was imported — ${summary.errors.length} row(s) could not be read. ${preview}`, message: null };
    }

    await markConnectionSynced(companyId, connectionId, null);
    await recordIngestionRun(supabase, companyId, {
      connectionId,
      stream: "sales_record",
      method: "google_sheet",
      rowsReceived: summary.rowsReceived,
      rowsImported: summary.imported,
      rowsFailed: 0,
    });

    revalidatePath("/sales");
    revalidatePath("/inventory");
    revalidatePath("/data-sources/sheets");
    return {
      error: null,
      message: `Imported ${summary.imported} new order(s); skipped ${summary.skipped} already present.`,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Sync failed.";
    await markConnectionSynced(companyId, connectionId, message);
    await recordIngestionRun(supabase, companyId, {
      connectionId,
      stream: "sales_record",
      method: "google_sheet",
      rowsReceived: 0,
      rowsImported: 0,
      rowsFailed: 0,
      error: message,
    });
    return { error: message, message: null };
  }
}

export async function deleteConnectionAction(connectionId: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await deleteConnection(companyId, connectionId);
  revalidatePath("/data-sources/sheets");
  revalidatePath("/data-sources");
}
