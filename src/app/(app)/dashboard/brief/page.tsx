import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getCachedFindingsMap } from "@/features/copilot/services/copilot.service";
import { Card } from "@/components/ui/card";
import { getLocale } from "@/lib/i18n/locale";
import { formatRelativeTime } from "@/lib/format";

/**
 * Shows the CEO advisor's cached finding as the "Executive Brief" — reads
 * cache only, same as every page except /dashboard itself (see its
 * comment for why only that route is allowed to trigger a live call).
 */
export default async function ExecutiveBriefPage() {
  const { data } = await requireDashboardSession();
  const [findings, locale] = await Promise.all([getCachedFindingsMap(data.companyId), getLocale()]);
  const t = locale === "th";
  const ceoFinding = findings.get("ceo");
  const ceoUnlocked = data.agents.find((a) => a.id === "ceo")?.unlocked ?? false;

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/dashboard/brief"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "สรุปผู้บริหารโดย AI" : "AI Executive Brief"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "มุมมองภาพรวมจากที่ปรึกษา CEO" : "The CEO advisor's overall-picture view."}
        </p>
      </div>

      <Card className="p-6">
        {!ceoUnlocked ? (
          <p className="text-sm text-[var(--color-ink-muted)]">
            {t ? "ที่ปรึกษา CEO ไม่ได้อยู่ในแพ็กเกจปัจจุบัน" : "The CEO advisor isn't included in your current plan."}
          </p>
        ) : ceoFinding ? (
          <>
            <p className="text-sm leading-relaxed text-[var(--color-ink)]">{ceoFinding.findingText}</p>
            <p className="mt-3 text-[10px] text-[var(--color-ink-muted)]">
              {formatRelativeTime(ceoFinding.generatedAt)}
            </p>
          </>
        ) : (
          <p className="text-sm text-[var(--color-ink-muted)]">
            {t ? "ยังไม่มีสรุป — เข้าไปที่แดชบอร์ดเพื่อสร้างข้อมูลล่าสุด" : "No brief yet — visit the dashboard to generate one."}
          </p>
        )}
      </Card>
    </AppShell>
  );
}
