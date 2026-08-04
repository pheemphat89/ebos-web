import { AppShell } from "@/components/layouts/AppShell";
import ARAPEntry from "@/components/prototype/execution/ARAPEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("arApEntry", lang)} lang={lang}>
      <ARAPEntry lang={lang} />
    </AppShell>
  );
}
