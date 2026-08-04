import { AppShell } from "@/components/layouts/AppShell";
import { AIAgentsView } from "@/components/prototype/PageViews";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("overview")]);
  return (
    <AppShell title={tr("aiAgents", lang)} lang={lang} role={role}>
      <AIAgentsView lang={lang} />
    </AppShell>
  );
}
