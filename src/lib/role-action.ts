"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { parseRole, ROLE_COOKIE } from "@/config/roles";

/**
 * Switches the acting role.
 *
 * A development affordance, not an authorisation mechanism: the value
 * lives in a client-writable cookie. It exists so the access matrix can
 * be exercised before Supabase Auth lands. Once it does, role comes from
 * the authenticated session and this action is deleted.
 */
export async function setRoleAction(formData: FormData): Promise<void> {
  const role = parseRole(String(formData.get("role") ?? ""));

  const store = await cookies();
  store.set(ROLE_COOKIE, role, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  // Role changes which nav groups render, so the whole shell must refresh.
  revalidatePath("/", "layout");
}
