import { AppShell } from "@/components/layouts/AppShell";
import { FinanceView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("operations")]);
  return (
    <AppShell title={tr("finance", lang)} lang={lang} role={role}>
      <FinanceView lang={lang} />
    </AppShell>
  );
}
