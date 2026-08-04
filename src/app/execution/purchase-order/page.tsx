import { AppShell } from "@/components/layouts/AppShell";
import POEntry from "@/components/prototype/execution/POEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("poEntry", lang)} lang={lang}>
      <POEntry lang={lang} />
    </AppShell>
  );
}
