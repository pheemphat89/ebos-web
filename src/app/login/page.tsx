import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/shared/Card";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { APP_NAME } from "@/config/navigation";
import { getLang } from "@/lib/i18n-server";
import { getSession } from "@/lib/session";

export default async function LoginPage() {
  const [lang, session] = await Promise.all([getLang(), getSession()]);
  // Already signed in — no reason to show a login form.
  if (session.authenticated) redirect("/dashboard");
  const th = lang === "th";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--color-canvas)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-5 flex items-center justify-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-sm font-bold text-white">
            E
          </span>
          <span className="text-base font-semibold text-[var(--color-ink)]">{APP_NAME}</span>
        </div>

        <Card>
          <CardContent className="pt-5">
            <h1 className="mb-1 text-sm font-semibold text-[var(--color-ink)]">
              {th ? "เข้าสู่ระบบ" : "Sign in"}
            </h1>
            <p className="mb-4 text-xs text-[var(--color-ink-muted)]">
              {th
                ? "สิทธิ์การเข้าถึงกำหนดตามบทบาทของบัญชีคุณ"
                : "Your access is determined by the role on your account."}
            </p>
            <LoginForm lang={lang} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
