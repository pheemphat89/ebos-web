import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("overview")]);
  return (
    <AppShell title={tr("analysis", lang)} lang={lang} role={role}>
      <ModuleStub
        lang={lang}
        needsEn="Analysis reads from sales, cost and inventory tables that do not exist yet. Create the schema in Document/04_DATABASE_DESIGN.md, then load data through Execution."
        needsTh="การวิเคราะห์ต้องอ่านจากตารางการขาย ต้นทุน และสต็อก ซึ่งยังไม่ได้สร้าง — สร้างสคีมาตาม Document/04_DATABASE_DESIGN.md แล้วบันทึกข้อมูลผ่านเมนูบันทึกข้อมูล"
      />
    </AppShell>
  );
}
