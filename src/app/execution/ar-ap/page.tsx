import { AppShell } from "@/components/layouts/AppShell";
import ARAPEntry from "@/components/prototype/execution/ARAPEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("execution")]);
  return (
    <AppShell title={tr("arApEntry", lang)} lang={lang} role={role}>
      <ARAPEntry lang={lang} />
    </AppShell>
  );
}
