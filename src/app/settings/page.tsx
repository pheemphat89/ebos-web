import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("configuration")]);
  return (
    <AppShell title={tr("settings", lang)} lang={lang} role={role}>
      <ModuleStub
        lang={lang}
        needsEn="Settings covers company profile, users and roles. Those tables are listed in Document/04_DATABASE_DESIGN.md but not created yet."
        needsTh="หน้าตั้งค่าครอบคลุมข้อมูลบริษัท ผู้ใช้ และสิทธิ์ ซึ่งตารางเหล่านี้ระบุไว้ใน Document/04_DATABASE_DESIGN.md แต่ยังไม่ได้สร้าง"
      />
    </AppShell>
  );
}
