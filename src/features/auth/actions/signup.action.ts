"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface SignupFormState {
  error: string | null;
  checkEmail: boolean;
}

/**
 * Only creates the auth user. Company + membership provisioning happens
 * lazily on first dashboard visit (see requireDashboardSession /
 * provisionDefaultCompany) — this action doesn't need to know whether
 * the project requires email confirmation or not, it just handles both
 * outcomes signUp() can return.
 */
export async function signupAction(
  _prevState: SignupFormState,
  formData: FormData
): Promise<SignupFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter both your email and password.", checkEmail: false };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters.", checkEmail: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message, checkEmail: false };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return { error: null, checkEmail: true };
}
