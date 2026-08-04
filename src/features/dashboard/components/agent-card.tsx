import Link from "next/link";
import { Card } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { AgentViewModel } from "../services/dashboard.service";

interface AgentCardProps {
  agent: AgentViewModel;
  dict: Dictionary;
}

/**
 * The page only ever renders unlocked agents (see dashboard-view.tsx),
 * so this component doesn't need to handle a locked state itself — it
 * has one job: show what one advisor found. Keeping it single-purpose
 * makes it trivial to reuse on a future "ask the board" detail page.
 */
export function AgentCard({ agent, dict }: AgentCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--color-brand-subtle)] font-[var(--font-mono)] text-[10px] font-semibold text-[var(--color-warning)]">
          {agent.id.toUpperCase()}
        </div>
        <span className="text-[13px] font-semibold text-[var(--color-ink)]">{agent.label}</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
        {agent.latestFinding ?? "No findings yet — connect a data source to get started."}
      </p>
      {agent.findingError && (
        <p className="mt-1.5 text-[10px] text-[var(--color-danger)]" title={agent.findingError}>
          ⚠ AI Copilot couldn&apos;t refresh — check API key/billing
        </p>
      )}
      <div className="mt-3 flex items-center justify-between">
        <Link href={`/agents/${agent.id}` as never} className="text-xs font-semibold text-[var(--color-warning)] hover:underline">
          {dict.dashboard.askArrow}
        </Link>
        {agent.findingGeneratedAt && (
          <span className="text-[10px] text-[var(--color-ink-muted)]">{formatRelativeTime(agent.findingGeneratedAt)}</span>
        )}
      </div>
    </Card>
  );
}
