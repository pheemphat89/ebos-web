import { AppShell } from "@/components/layouts/AppShell";
import { InventoryView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("operations")]);
  return (
    <AppShell title={tr("inventory2", lang)} lang={lang} role={role}>
      <InventoryView lang={lang} />
    </AppShell>
  );
}
