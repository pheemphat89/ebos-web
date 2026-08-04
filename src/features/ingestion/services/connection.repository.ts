import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { ExecutionStream, InputMethod } from "@/domain/ingestion/stream.types";

export type ConnectionRow = Database["public"]["Tables"]["data_connections"]["Row"];
export type IngestionRunRow = Database["public"]["Tables"]["ingestion_runs"]["Row"];

export async function listConnections(companyId: string): Promise<ConnectionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("data_connections")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load data connections: ${error.message}`);
  return data ?? [];
}

export async function getConnection(companyId: string, id: string): Promise<ConnectionRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("data_connections")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load connection: ${error.message}`);
  return data;
}

export async function createConnection(
  companyId: string,
  input: { stream: ExecutionStream; method: InputMethod; name: string; config: Record<string, string> }
): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("data_connections")
    .insert({
      company_id: companyId,
      stream: input.stream,
      method: input.method,
      name: input.name,
      config: input.config,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(`Could not save connection: ${error?.message}`);
  return data.id;
}

export async function deleteConnection(companyId: string, id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("data_connections").delete().eq("company_id", companyId).eq("id", id);
  if (error) throw new Error(`Could not delete connection: ${error.message}`);
}

export async function markConnectionSynced(
  companyId: string,
  id: string,
  error: string | null
): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from("data_connections")
    .update({
      last_sync_at: new Date().toISOString(),
      last_error: error,
      status: error ? "error" : "active",
    })
    .eq("company_id", companyId)
    .eq("id", id);
}

/** Most recent import attempts across every method — the sync history on Data sources. */
export async function listRecentRuns(companyId: string, limit = 20): Promise<IngestionRunRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ingestion_runs")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Could not load ingestion history: ${error.message}`);
  return data ?? [];
}
