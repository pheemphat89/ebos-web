import { notFound, redirect } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { ComingSoonReport } from "@/components/coming-soon-report";
import { getReport, DEPARTMENT_PLACEHOLDER_REASON } from "@/domain/analytics/report-catalog";
import { getLocale } from "@/lib/i18n/locale";

export default async function AnalyticsReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = getReport(slug);
  if (!report) notFound();
  if (report.href) redirect(report.href as never);

  const { data } = await requireDashboardSession();
  const locale = await getLocale();
  const reason = DEPARTMENT_PLACEHOLDER_REASON[report.department];

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref={`/analytics/${slug}`}
    >
      <ComingSoonReport
        labelEn={report.labelEn}
        labelTh={report.labelTh}
        locale={locale}
        reasonEn={reason.en}
        reasonTh={reason.th}
      />
    </AppShell>
  );
}
