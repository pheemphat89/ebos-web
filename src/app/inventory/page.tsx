import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("inventory", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="Stock on hand is derived from the stock_movements ledger, which does not exist yet."
        needsTh="ยอดคงเหลือคำนวณจากบัญชีการเคลื่อนไหว stock_movements ซึ่งยังไม่ได้สร้าง"
      />
    </AppShell>
  );
}
