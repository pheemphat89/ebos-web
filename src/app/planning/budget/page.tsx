import { AppShell } from "@/components/layouts/AppShell";
import BudgetForecast from "@/components/prototype/planning/BudgetForecast";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("planning")]);
  return (
    <AppShell title={tr("budgetForecast", lang)} lang={lang} role={role}>
      <BudgetForecast lang={lang} />
    </AppShell>
  );
}
