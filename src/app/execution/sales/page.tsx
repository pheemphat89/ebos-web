import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("salesEntry", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="The sales entry form needs the products and customers tables before a line item can reference anything."
        needsTh="ฟอร์มบันทึกการขายต้องมีตารางสินค้าและลูกค้าก่อน จึงจะอ้างอิงรายการสินค้าได้"
      />
    </AppShell>
  );
}
