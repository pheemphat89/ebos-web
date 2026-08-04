import { AppShell } from "@/components/layouts/AppShell";
import { SalesView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("sales", lang)} lang={lang}>
      <SalesView lang={lang} />
    </AppShell>
  );
}
