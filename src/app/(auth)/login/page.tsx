import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/login-form";
import { getDictionary } from "@/lib/i18n/locale";

export default async function LoginPage() {
  const dict = await getDictionary();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas-subtle)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="h-6 w-6 rounded-md bg-[var(--color-brand)]" />
          <span className="font-[var(--font-display)] text-base font-semibold text-[var(--color-ink)]">
            EBOS
          </span>
        </div>

        <Card className="p-6">
          <h1 className="text-center font-[var(--font-display)] text-lg font-semibold text-[var(--color-ink)]">
            {dict.login.welcomeBack}
          </h1>
          <p className="mb-6 mt-1 text-center text-xs text-[var(--color-ink-muted)]">{dict.login.subtitle}</p>

          <LoginForm dict={dict} />
        </Card>

        <p className="mt-4 text-center text-xs text-[var(--color-ink-muted)]">
          {dict.login.newToEbos}{" "}
          <Link href="/signup" className="font-semibold text-[var(--color-warning)] hover:underline">
            {dict.login.startFree}
          </Link>
        </p>
      </div>
    </div>
  );
}
