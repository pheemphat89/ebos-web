import "server-only";
import { getGeminiClient } from "@/lib/gemini";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/locale";
import { buildAdvisorContext } from "./context-builder";
import { AGENT_LABELS, AGENT_DOMAIN_LABELS } from "@/domain/plans/labels";
import type { AgentId } from "@/domain/plans/plan.types";
import type { Locale } from "@/lib/i18n/dictionary";

// "-latest" aliases hot-swap to the current stable Flash release, so this
// doesn't go stale the way a dated model id does (gemini-2.5-flash was
// retired for new API keys shortly after this was first wired up).
const FINDING_MODEL = "gemini-flash-latest";
const ASK_MODEL = "gemini-flash-latest";

// The free tier's per-minute quota is shared across the whole project and
// tight enough (single digits) that regenerating all ~5 advisors on every
// dashboard load — including rapid repeat loads from a page refresh or
// React's dev-mode double-render — exhausts it immediately. A short
// cooldown keeps "regenerate on every visit" true in spirit (any visit
// more than a minute after the last one gets fully fresh findings)
// without hammering the quota on back-to-back reloads.
const REFRESH_COOLDOWN_MS = 60_000;

const LOCALE_NAME: Record<Locale, string> = { th: "Thai (ภาษาไทย)", en: "English" };

function personaSystemPrompt(agentId: AgentId, locale: Locale): string {
  return `You are the ${AGENT_LABELS[agentId]} — ${AGENT_DOMAIN_LABELS[agentId]} — advisor on an AI board of advisors for a small/medium business, inside a product called HIVE. You speak in plain, direct, non-corporate language. You ONLY state what is directly supported by the data you're given. Never invent numbers, trends, or facts that aren't present in the data. If the data shows nothing notable, say so plainly instead of inventing urgency. Respond in ${LOCALE_NAME[locale]}, regardless of what language the data labels below are in.`;
}

export interface FindingResult {
  findingText: string;
  generatedAt: string;
}

async function persistFinding(companyId: string, agentId: AgentId, findingText: string): Promise<FindingResult> {
  const supabase = await createClient();
  const generatedAt = new Date().toISOString();
  const { error } = await supabase
    .from("agent_findings")
    .upsert(
      { company_id: companyId, agent_id: agentId, finding_text: findingText, generated_at: generatedAt },
      { onConflict: "company_id,agent_id" }
    );
  if (error) throw new Error(`Could not save finding: ${error.message}`);
  return { findingText, generatedAt };
}

export async function getCachedFinding(companyId: string, agentId: AgentId): Promise<FindingResult | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("agent_findings")
    .select("finding_text, generated_at")
    .eq("company_id", companyId)
    .eq("agent_id", agentId)
    .maybeSingle();
  if (!data) return null;
  return { findingText: data.finding_text, generatedAt: data.generated_at };
}

/**
 * One query for every agent's cached finding — used by dashboard.service.ts
 * (which every page reads via requireDashboardSession) so that just
 * loading, say, /products never triggers an LLM call. Only the /dashboard
 * route itself calls generateFinding live — see its page.tsx.
 */
export async function getCachedFindingsMap(companyId: string): Promise<Map<AgentId, FindingResult>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("agent_findings")
    .select("agent_id, finding_text, generated_at")
    .eq("company_id", companyId);

  return new Map(
    (data ?? []).map((row) => [row.agent_id, { findingText: row.finding_text, generatedAt: row.generated_at }])
  );
}

/** Calls Gemini and persists the result. Throws on API failure — callers needing graceful degradation should use getFindingWithFallback. */
export async function generateFinding(companyId: string, agentId: AgentId): Promise<FindingResult> {
  const [context, dict, locale] = await Promise.all([
    buildAdvisorContext(companyId, agentId),
    getDictionary(),
    getLocale(),
  ]);

  // Personas with no connected data model (CHRO, CTO) never call the API —
  // there'd be nothing to ground a finding in, only room to invent one.
  if (!context.hasData) {
    return persistFinding(companyId, agentId, dict.copilot.noDataSource);
  }

  const client = getGeminiClient();
  const response = await client.models.generateContent({
    model: FINDING_MODEL,
    contents: `Here is today's data for this business:\n\n${context.summary}\n\nGive your single most important finding or flag, in your voice as the ${AGENT_LABELS[agentId]}. One or two sentences, no preamble.`,
    config: {
      systemInstruction: personaSystemPrompt(agentId, locale),
      maxOutputTokens: 150,
    },
  });

  const text = (response.text ?? "").trim();
  return persistFinding(companyId, agentId, text || dict.copilot.nothingNotable);
}

export interface FindingWithStatus extends FindingResult {
  isLive: boolean;
  error?: string;
}

/**
 * What the dashboard actually calls: try a live Claude call, and if it
 * fails for any reason (missing/invalid API key, rate limit, network),
 * fall back to the last cached finding rather than breaking the page.
 */
export async function getFindingWithFallback(companyId: string, agentId: AgentId): Promise<FindingWithStatus> {
  const cachedFirst = await getCachedFinding(companyId, agentId);
  if (cachedFirst && Date.now() - new Date(cachedFirst.generatedAt).getTime() < REFRESH_COOLDOWN_MS) {
    return { ...cachedFirst, isLive: true };
  }

  try {
    const result = await generateFinding(companyId, agentId);
    return { ...result, isLive: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not refresh this advisor's finding.";
    console.error(`[copilot] generateFinding failed for agent "${agentId}":`, e);
    if (cachedFirst) return { ...cachedFirst, isLive: false, error: message };
    const dict = await getDictionary();
    return {
      findingText: dict.copilot.temporarilyUnavailable,
      generatedAt: new Date().toISOString(),
      isLive: false,
      error: message,
    };
  }
}

export async function askAdvisor(companyId: string, agentId: AgentId, question: string): Promise<string> {
  const [context, dict, locale] = await Promise.all([
    buildAdvisorContext(companyId, agentId),
    getDictionary(),
    getLocale(),
  ]);

  if (!context.hasData) {
    return dict.copilot.noDataSource;
  }

  const client = getGeminiClient();
  const response = await client.models.generateContent({
    model: ASK_MODEL,
    contents: `Here is today's data for this business:\n\n${context.summary}\n\nQuestion: ${question}\n\nAnswer directly, grounded only in the data above. If the data doesn't contain what's needed to answer, say so plainly.`,
    config: {
      systemInstruction: personaSystemPrompt(agentId, locale),
      maxOutputTokens: 300,
    },
  });

  return (response.text ?? "").trim() || dict.copilot.couldNotAnswer;
}
