import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("finance", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="Finance needs AR/AP entries and a general ledger before cash position or ageing can be computed."
        needsTh="หน้าการเงินต้องมีข้อมูลลูกหนี้/เจ้าหนี้และสมุดบัญชีแยกประเภท จึงจะคำนวณสถานะเงินสดและอายุหนี้ได้"
      />
    </AppShell>
  );
}
