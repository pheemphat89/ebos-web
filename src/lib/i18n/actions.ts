"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE } from "./locale";
import type { Locale } from "./dictionary";

export async function setLocaleAction(formData: FormData): Promise<void> {
  const locale = String(formData.get("locale") ?? "");
  if (locale !== "th" && locale !== "en") return;

  const store = await cookies();
  store.set(LOCALE_COOKIE, locale satisfies Locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}
