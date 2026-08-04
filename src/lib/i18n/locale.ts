import "server-only";
import { cookies } from "next/headers";
import { dictionaries, type Locale, type Dictionary } from "./dictionary";

const LOCALE_COOKIE = "ebos_locale";

/** Thai is the default locale per product decision — see the locale switcher in Settings. */
const DEFAULT_LOCALE: Locale = "th";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return value === "en" || value === "th" ? value : DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<Dictionary> {
  const locale = await getLocale();
  return dictionaries[locale] as Dictionary;
}

export { LOCALE_COOKIE };
