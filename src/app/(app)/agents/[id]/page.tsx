import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { AskAdvisorForm } from "@/features/copilot/components/ask-advisor-form";
import { Card } from "@/components/ui/card";
import { ALL_AGENT_IDS } from "@/domain/plans/labels";
import { getAdvisorCopy } from "@/features/marketing/data/advisors";
import { formatRelativeTime } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";
import type { AgentId } from "@/domain/plans/plan.types";

function isAgentId(id: string): id is AgentId {
  return (ALL_AGENT_IDS as readonly string[]).includes(id);
}

export default async function AgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isAgentId(id)) notFound();

  const { data } = await requireDashboardSession();
  const agent = data.agents.find((a) => a.id === id);
  if (!agent || !agent.unlocked) notFound();

  const locale = await getLocale();
  const t = locale === "th";
  const domain = getAdvisorCopy(locale).find((a) => a.id === id)?.domain ?? id.toUpperCase();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/dashboard"
    >
      <Link href="/dashboard#board" className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← {t ? "กลับไปแดชบอร์ด" : "Back to dashboard"}
      </Link>

      <div className="mb-6 mt-3 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--color-brand-subtle)] font-[var(--font-mono)] text-xs font-semibold text-[var(--color-warning)]">
          {agent.label}
        </div>
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">{domain}</h1>
          <p className="text-xs text-[var(--color-ink-muted)]">
            {t ? `ที่ปรึกษา ${agent.label} ของคุณ` : `Your ${agent.label} advisor`}
          </p>
        </div>
      </div>

      <Card className="mb-6 p-6">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
            {t ? "ข้อมูลล่าสุด" : "Latest finding"}
          </span>
          {agent.findingGeneratedAt && (
            <span className="text-[10px] text-[var(--color-ink-muted)]">
              {t ? "อัปเดตแล้ว" : "Updated"} {formatRelativeTime(agent.findingGeneratedAt)}
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed text-[var(--color-ink)]">
          {agent.latestFinding ?? (t ? "ยังไม่มีข้อมูล — ไปที่แดชบอร์ดเพื่อสร้างข้อมูล" : "No findings yet — visit the dashboard to generate one.")}
        </p>
      </Card>

      <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">{t ? "ถามคำถาม" : "Ask a question"}</h2>
      <AskAdvisorForm agentId={id} agentLabel={agent.label} locale={locale} />
      <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
        {t
          ? `ตอบโดย AI โดยอ้างอิงข้อมูล${domain}จริงของคุณเท่านั้น — ไม่ใช่แชทบอททั่วไป`
          : `Answered by AI, grounded only in your actual ${domain.toLowerCase()} data — not a general chatbot.`}
      </p>
    </AppShell>
  );
}
