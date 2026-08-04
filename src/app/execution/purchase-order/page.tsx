import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("poEntry", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="Purchase orders need the suppliers and products tables before a line item can reference anything."
        needsTh="ใบสั่งซื้อต้องมีตารางซัพพลายเออร์และสินค้าก่อน จึงจะอ้างอิงรายการสินค้าได้"
      />
    </AppShell>
  );
}
