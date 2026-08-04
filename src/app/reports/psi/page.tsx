import { AppShell } from "@/components/layouts/AppShell";
import PSIReport from "@/components/prototype/reports/PSIReport";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("reports")]);
  return (
    <AppShell title={tr("psiReport", lang)} lang={lang} role={role}>
      <PSIReport lang={lang} />
    </AppShell>
  );
}
