import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getCachedFindingsMap } from "@/features/copilot/services/copilot.service";
import { Card } from "@/components/ui/card";
import { getLocale } from "@/lib/i18n/locale";
import { formatRelativeTime } from "@/lib/format";

/** Every unlocked advisor's finding except the CEO's (that's the Executive Brief) — read cache only, see brief/page.tsx. */
export default async function AiRecommendationPage() {
  const { data } = await requireDashboardSession();
  const [findings, locale] = await Promise.all([getCachedFindingsMap(data.companyId), getLocale()]);
  const t = locale === "th";
  const agents = data.agents.filter((a) => a.unlocked && a.id !== "ceo");

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/dashboard/recommendations"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "คำแนะนำจาก AI" : "AI Recommendation"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "สิ่งที่ที่ปรึกษาแต่ละคนพบล่าสุด" : "What each advisor found most recently."}
        </p>
      </div>

      {agents.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ไม่มีที่ปรึกษาที่ใช้งานได้ในแพ็กเกจนี้" : "No advisors are active on this plan."}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {agents.map((agent) => {
            const finding = findings.get(agent.id);
            return (
              <Card key={agent.id} className="p-4">
                <div className="mb-1 flex items-center justify-between">
                  <Link
                    href={`/agents/${agent.id}` as never}
                    className="text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-warning)]"
                  >
                    {agent.label}
                  </Link>
                  {finding && (
                    <span className="text-[10px] text-[var(--color-ink-muted)]">{formatRelativeTime(finding.generatedAt)}</span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {finding?.findingText ?? (t ? "ยังไม่มีข้อมูล" : "No finding yet.")}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
