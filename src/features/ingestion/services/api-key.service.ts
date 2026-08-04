import "server-only";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { Database } from "@/lib/supabase/database.types";

export type ApiKeyRow = Database["public"]["Tables"]["api_keys"]["Row"];

const KEY_PREFIX = "ebos_sk_";
/** Enough entropy that guessing is infeasible; keys are never rate-limited by obscurity alone. */
const KEY_BYTES = 24;

function hashKey(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}

/**
 * Creates a key and returns the plaintext exactly once.
 *
 * Only the SHA-256 hash is persisted, so a database leak does not hand an
 * attacker working credentials, and nobody — including us — can recover a
 * key after this call returns. The UI must tell the user to copy it now.
 */
export async function createApiKey(
  companyId: string,
  name: string
): Promise<{ plaintext: string; row: ApiKeyRow }> {
  const plaintext = KEY_PREFIX + randomBytes(KEY_BYTES).toString("hex");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("api_keys")
    .insert({
      company_id: companyId,
      name,
      key_prefix: plaintext.slice(0, KEY_PREFIX.length + 6),
      key_hash: hashKey(plaintext),
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Could not create API key: ${error?.message}`);
  return { plaintext, row: data };
}

export async function listApiKeys(companyId: string): Promise<ApiKeyRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("api_keys")
    .select("*")
    .eq("company_id", companyId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load API keys: ${error.message}`);
  return data ?? [];
}

/** Soft-revoke: the row is kept so ingestion_runs referencing this key stay explainable. */
export async function revokeApiKey(companyId: string, id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("company_id", companyId)
    .eq("id", id);

  if (error) throw new Error(`Could not revoke API key: ${error.message}`);
}

/**
 * Resolves a presented key to the company it belongs to, for the inbound
 * ingest API.
 *
 * Runs under the service role because the caller is an external system with
 * no Supabase session — RLS would reject the lookup outright. The company_id
 * returned here is the ONLY thing that scopes the subsequent writes, which
 * is why the route must never take a company id from the request body.
 */
export async function resolveApiKey(presented: string): Promise<{ companyId: string; keyId: string } | null> {
  if (!presented.startsWith(KEY_PREFIX)) return null;

  const supabase = createServiceClient();
  const presentedHash = hashKey(presented);

  const { data, error } = await supabase
    .from("api_keys")
    .select("id, company_id, key_hash, revoked_at")
    .eq("key_hash", presentedHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error || !data) return null;

  // The lookup above already matched on the hash, so this comparison is
  // belt-and-braces against any future change that widens the query.
  const a = Buffer.from(presentedHash, "hex");
  const b = Buffer.from(data.key_hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  await supabase.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);

  return { companyId: data.company_id, keyId: data.id };
}
