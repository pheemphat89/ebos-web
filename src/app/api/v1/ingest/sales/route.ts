import { resolveApiKey } from "@/features/ingestion/services/api-key.service";
import { createServiceClient, hasServiceRoleKey } from "@/lib/supabase/service";
import { ingestSalesRows, recordIngestionRun } from "@/features/ingestion/services/sales-ingest.service";
import type { FlatSalesRow } from "@/domain/ingestion/sales-record.parse";

/**
 * POST /api/v1/ingest/sales
 *
 * The generic inbound door for sales records. Any system that can send an
 * HTTP POST — a POS webhook, Zapier, Make, n8n, a warehouse script — feeds
 * HIVE through here, which is why there is no vendor-specific POS or Meta
 * connector: those become a mapping exercise on the sender's side rather
 * than a new pipeline here.
 *
 *   curl -X POST https://<host>/api/v1/ingest/sales \
 *     -H "Authorization: Bearer ebos_sk_…" \
 *     -H "Content-Type: application/json" \
 *     -d '{"rows":[{"order_no":"POS-1","order_date":"2026-08-03",
 *                   "customer_name":"Walk-in","sku":"SKU-001",
 *                   "quantity":2,"unit_price_exvat":100,"status":"fulfilled"}]}'
 *
 * Retries are safe: an order_no already present for the company is skipped,
 * not duplicated.
 */

const MAX_ROWS = 5000;

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!hasServiceRoleKey()) {
    return json(
      { error: "This HIVE instance has no SUPABASE_SERVICE_ROLE_KEY configured, so the ingest API is disabled." },
      503
    );
  }

  const header = request.headers.get("authorization") ?? "";
  const presented = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!presented) {
    return json({ error: "Missing Authorization: Bearer <api key> header." }, 401);
  }

  const resolved = await resolveApiKey(presented);
  if (!resolved) return json({ error: "Invalid or revoked API key." }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body must be valid JSON." }, 400);
  }

  const rows = (body as { rows?: unknown })?.rows;
  if (!Array.isArray(rows)) {
    return json({ error: 'Body must be {"rows": [ … ]}.' }, 400);
  }
  if (rows.length === 0) return json({ error: "rows is empty." }, 400);
  if (rows.length > MAX_ROWS) {
    return json({ error: `rows is limited to ${MAX_ROWS} per request.` }, 413);
  }

  const supabase = createServiceClient();

  try {
    // companyId comes from the authenticated key, never from the payload —
    // that is what keeps one tenant from writing into another's data now
    // that RLS is bypassed by the service role.
    const summary = await ingestSalesRows(supabase, resolved.companyId, rows as FlatSalesRow[]);

    await recordIngestionRun(supabase, resolved.companyId, {
      stream: "sales_record",
      method: "api",
      rowsReceived: summary.rowsReceived,
      rowsImported: summary.imported,
      rowsFailed: summary.failed,
      error: summary.errors.length > 0 ? `${summary.errors.length} row(s) rejected` : null,
    });

    // Partial success is reported as 207 so a caller can distinguish
    // "everything landed" from "some rows need fixing" without parsing prose.
    const status = summary.errors.length > 0 ? 207 : 200;
    return json(
      {
        received: summary.rowsReceived,
        imported: summary.imported,
        skipped: summary.skipped,
        failed: summary.failed,
        errors: summary.errors.slice(0, 50),
      },
      status
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ingest failed.";
    await recordIngestionRun(supabase, resolved.companyId, {
      stream: "sales_record",
      method: "api",
      rowsReceived: rows.length,
      rowsImported: 0,
      rowsFailed: rows.length,
      error: message,
    });
    return json({ error: message }, 422);
  }
}

export function GET(): Response {
  return json({ error: "Use POST. See /data-sources/api for the request format." }, 405);
}
