"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface LoginFormState {
  error: string | null;
}

/**
 * Server Action, invoked directly from the form's `action` prop. This
 * keeps Supabase auth calls off the client entirely — the browser never
 * sees an API key or a fetch call, only a form POST, which is both
 * simpler and more secure than a client-side signInWithPassword call
 * wired to a custom API route.
 */
export async function loginAction(
  _prevState: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter both your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "That email and password don't match an HIVE account." };
  }

  redirect("/dashboard");
}
