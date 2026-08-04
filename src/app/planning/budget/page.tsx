import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Page() {
  const lang = await getLang();
  return (
    <AppShell title={tr("budgetForecast", lang)} lang={lang}>
      <ModuleStub
        lang={lang}
        needsEn="Budget and forecast need a budget table holding plan-versus-actual by period. It is listed in Document/04_DATABASE_DESIGN.md but not created yet."
        needsTh="งบประมาณและพยากรณ์ต้องมีตาราง budget ที่เก็บแผนเทียบกับผลจริงรายงวด ซึ่งระบุไว้ใน Document/04_DATABASE_DESIGN.md แต่ยังไม่ได้สร้าง"
      />
    </AppShell>
  );
}
