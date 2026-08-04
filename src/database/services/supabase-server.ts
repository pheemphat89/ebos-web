import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "../types/database.types";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 *
 * Reads and writes the auth cookie via Next's cookies() API, so every query
 * runs as the signed-in user. That is what makes Postgres Row-Level
 * Security enforce tenant isolation — rather than relying on application
 * code to remember a `where company_id = ...` on every query, which it
 * eventually will not.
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
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component render path where cookie
            // mutation is not allowed. Safe to ignore as long as middleware
            // refreshes the session.
          }
        },
      },
    }
  );
}
