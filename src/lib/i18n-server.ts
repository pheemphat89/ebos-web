import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, DEFAULT_LANG, type Lang } from "./i18n";

/**
 * Server-side language resolution.
 *
 * Split out from i18n.ts because that file is imported by Client
 * Components; next/headers there would pull a server-only API into the
 * browser bundle and break the app at runtime. The `server-only` import
 * turns any accidental client import into a build error rather than a
 * runtime one.
 */
export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === "en" ? "en" : DEFAULT_LANG;
}
