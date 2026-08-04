import { AppShell } from "@/components/layouts/AppShell";
import BudgetForecast from "@/components/prototype/planning/BudgetForecast";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("budgetForecast", lang)} lang={lang}>
      <BudgetForecast lang={lang} />
    </AppShell>
  );
}
