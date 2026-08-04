import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("configuration")]);
  return (
    <AppShell title={tr("dataSetup", lang)} lang={lang} role={role}>
      <ModuleStub
        lang={lang}
        needsEn="Data setup will manage products, suppliers, categories and warehouses once the schema is created."
        needsTh="หน้าตั้งค่าข้อมูลจะใช้จัดการสินค้า ซัพพลายเออร์ หมวดหมู่ และคลังสินค้า เมื่อสร้างสคีมาเรียบร้อยแล้ว"
      />
    </AppShell>
  );
}
