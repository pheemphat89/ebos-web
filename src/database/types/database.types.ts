/**
 * Supabase schema types.
 *
 * This file should be GENERATED, not hand-written:
 *
 *   npx supabase gen types typescript --project-id <id> \
 *     > src/database/types/database.types.ts
 *
 * The stub below exists only so the Supabase clients type-check before the
 * schema is created. Replace the whole file with generated output once the
 * tables in Document/04_DATABASE_DESIGN.md exist — do not maintain both by
 * hand, they will drift.
 *
 * `Relationships: []` on every table and `Functions` on every schema are
 * required by @supabase/supabase-js's generic constraints; omitting them
 * silently collapses every `.from(...)` result to `never` rather than
 * raising an error at the call site.
 */

export interface Database {
  public: {
    Tables: Record<
      string,
      {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      }
    >;
    Views: Record<string, { Row: Record<string, unknown>; Relationships: [] }>;
    Functions: Record<string, never>;
  };
}
