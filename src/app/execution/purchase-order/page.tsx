import { AppShell } from "@/components/layouts/AppShell";
import POEntry from "@/components/prototype/execution/POEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("execution")]);
  return (
    <AppShell title={tr("poEntry", lang)} lang={lang} role={role}>
      <POEntry lang={lang} />
    </AppShell>
  );
}
