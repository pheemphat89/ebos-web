import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("aiAgents", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="The AI Copilot answers from your own figures. With no data loaded it would have nothing to reason about, so it stays off rather than inventing advice."
        needsTh="ผู้ช่วย AI ตอบจากตัวเลขจริงของคุณ เมื่อยังไม่มีข้อมูล ระบบจะปิดไว้แทนที่จะแต่งคำแนะนำขึ้นมาเอง"
      />
    </AppShell>
  );
}
