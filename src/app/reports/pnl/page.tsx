import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("pnlReport", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="A profit and loss statement needs a general ledger — chart of accounts and journal entries. Neither exists yet, and P&L cannot be derived from sales records alone."
        needsTh="งบกำไรขาดทุนต้องมีสมุดบัญชีแยกประเภท (ผังบัญชีและรายการบันทึกบัญชี) ซึ่งยังไม่มี และไม่สามารถคำนวณจากบันทึกการขายเพียงอย่างเดียวได้"
      />
    </AppShell>
  );
}
