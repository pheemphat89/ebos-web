import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/**
 * Browser-side Supabase client. Import this only from files marked
 * "use client" — e.g. the login form's onSubmit handler. Server
 * Components and Server Actions must use ./server.ts instead, which
 * carries the request's cookies for session-aware queries and lets
 * Row-Level Security scope every query to the signed-in user's company.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
