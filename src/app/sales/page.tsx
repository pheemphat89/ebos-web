import { AppShell } from "@/components/layouts/AppShell";
import { SalesView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("operations")]);
  return (
    <AppShell title={tr("sales", lang)} lang={lang} role={role}>
      <SalesView lang={lang} />
    </AppShell>
  );
}
