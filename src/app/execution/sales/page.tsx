import { AppShell } from "@/components/layouts/AppShell";
import SalesEntry from "@/components/prototype/execution/SalesEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("execution")]);
  return (
    <AppShell title={tr("salesEntry", lang)} lang={lang} role={role}>
      <SalesEntry lang={lang} />
    </AppShell>
  );
}
