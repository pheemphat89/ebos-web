import { AppShell } from "@/components/layouts/AppShell";
import PnLReport from "@/components/prototype/reports/PnLReport";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("reports")]);
  return (
    <AppShell title={tr("pnlReport", lang)} lang={lang} role={role}>
      <PnLReport lang={lang} />
    </AppShell>
  );
}
