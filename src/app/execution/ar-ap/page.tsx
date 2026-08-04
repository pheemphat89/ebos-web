import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("arApEntry", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="AR/AP entry needs an ar_ap_entries table. It is listed in Document/04_DATABASE_DESIGN.md but not created yet."
        needsTh="การบันทึกลูกหนี้/เจ้าหนี้ต้องมีตาราง ar_ap_entries ซึ่งระบุไว้ใน Document/04_DATABASE_DESIGN.md แต่ยังไม่ได้สร้าง"
      />
    </AppShell>
  );
}
