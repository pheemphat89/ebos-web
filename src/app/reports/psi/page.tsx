import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("psiReport", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="PSI (Purchase-Sales-Inventory) needs stock_movements plus purchase and sales history to compare against."
        needsTh="รายงาน PSI ต้องมีตาราง stock_movements พร้อมประวัติการซื้อและการขายเพื่อนำมาเปรียบเทียบ"
      />
    </AppShell>
  );
}
