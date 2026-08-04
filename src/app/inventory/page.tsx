import { AppShell } from "@/components/layouts/AppShell";
import { InventoryView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("inventory2", lang)} lang={lang}>
      <InventoryView lang={lang} />
    </AppShell>
  );
}
