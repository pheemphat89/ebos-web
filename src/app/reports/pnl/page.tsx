import { AppShell } from "@/components/layouts/AppShell";
import PnLReport from "@/components/prototype/reports/PnLReport";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("pnlReport", lang)} lang={lang}>
      <PnLReport lang={lang} />
    </AppShell>
  );
}
