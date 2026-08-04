import { AppShell } from "@/components/layouts/AppShell";
import PSIReport from "@/components/prototype/reports/PSIReport";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("psiReport", lang)} lang={lang}>
      <PSIReport lang={lang} />
    </AppShell>
  );
}
