import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type DbClient = SupabaseClient<Database>;

/**
 * Service-role client — bypasses Row-Level Security.
 *
 * Used by exactly one caller: the inbound ingest API (/api/v1/ingest/*).
 * An external system posting sales from a POS or Zapier has no Supabase
 * session, so `auth.uid()` is null and every RLS policy would reject it.
 * That route authenticates the caller's API key instead, resolves the
 * company_id it belongs to, and scopes every write to that id in code.
 *
 * Never import this from a Server Component or Server Action — those run
 * as the signed-in user and must keep going through src/lib/supabase/server.ts
 * so RLS stays in force. Tenant isolation here is application-enforced,
 * which is why the API route resolves company_id from the key and never
 * from the request body.
 */
export function createServiceClient(): DbClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "The ingest API needs SUPABASE_SERVICE_ROLE_KEY in .env.local. " +
        "Copy it from Supabase → Project Settings → API → service_role."
    );
  }

  return createSupabaseClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}
