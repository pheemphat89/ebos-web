import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

/**
 * Server-side Supabase client for Server Components, Server Actions, and
 * Route Handlers. Reads/writes the auth cookie via Next's cookies() API so
 * every query runs as the signed-in user — this is what makes Postgres
 * Row-Level Security (see architecture doc, multi-tenancy section) actually
 * enforce tenant isolation, rather than relying on application code to
 * remember a WHERE company_id = ... clause on every query.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll is called from a Server Component in some render paths,
            // where cookie mutation isn't allowed. Safe to ignore as long as
            // middleware.ts (session refresh) is also configured — see README.
          }
        },
      },
    }
  );
}
