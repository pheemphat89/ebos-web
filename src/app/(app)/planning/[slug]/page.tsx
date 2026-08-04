import { notFound, redirect } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { ComingSoonReport } from "@/components/coming-soon-report";
import { getPlanningItem } from "@/domain/analytics/planning-catalog";
import { getLocale } from "@/lib/i18n/locale";

export default async function PlanningItemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getPlanningItem(slug);
  if (!item) notFound();
  if (item.href) redirect(item.href as never);

  const { data } = await requireDashboardSession();
  const locale = await getLocale();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref={`/planning/${slug}`}
    >
      <ComingSoonReport
        labelEn={item.labelEn}
        labelTh={item.labelTh}
        locale={locale}
        reasonEn="Planning & budgeting needs a budget/scenario data model, which EBOS hasn't built yet."
        reasonTh="การวางแผนและงบประมาณต้องการโครงสร้างข้อมูลงบประมาณ/สถานการณ์จำลอง ซึ่ง EBOS ยังไม่ได้สร้าง"
      />
    </AppShell>
  );
}
