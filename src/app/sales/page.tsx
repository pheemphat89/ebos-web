import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("sales", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="Sales analysis reads back what Execution records. Enter or import sales first."
        needsTh="การวิเคราะห์ยอดขายอ่านจากข้อมูลที่บันทึกไว้ กรุณาบันทึกหรือนำเข้าข้อมูลการขายก่อน"
      />
    </AppShell>
  );
}
