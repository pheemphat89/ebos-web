import { AppShell } from "@/components/layouts/AppShell";
import SalesEntry from "@/components/prototype/execution/SalesEntry";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("salesEntry", lang)} lang={lang}>
      <SalesEntry lang={lang} />
    </AppShell>
  );
}
