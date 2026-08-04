"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE } from "./i18n";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Persists the language choice in a cookie so it survives navigation and
 * reloads, and so the server renders the correct language on first paint —
 * localStorage would briefly flash the wrong language before hydration.
 *
 * Driven by a <form action>, not a click handler wrapped in
 * startTransition: React only re-renders after the action resolves when it
 * owns the submission, so the form route is what actually makes
 * revalidatePath take effect.
 */
export async function toggleLangAction(formData: FormData): Promise<void> {
  const next = formData.get("next") === "en" ? "en" : "th";

  const store = await cookies();
  store.set(LOCALE_COOKIE, next, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
  });

  // "layout" scope: language affects the shell on every route, not just
  // the page the toggle happened to be clicked on.
  revalidatePath("/", "layout");
}
