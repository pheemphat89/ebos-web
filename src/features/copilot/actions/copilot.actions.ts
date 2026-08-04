"use server";

import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { askAdvisor } from "../services/copilot.service";
import { ALL_AGENT_IDS } from "@/domain/plans/labels";
import type { AgentId } from "@/domain/plans/plan.types";

export interface AskState {
  answer: string | null;
  question: string | null;
  error: string | null;
}

function isAgentId(id: string): id is AgentId {
  return (ALL_AGENT_IDS as readonly string[]).includes(id);
}

export async function askAdvisorAction(agentIdRaw: string, _prev: AskState, formData: FormData): Promise<AskState> {
  if (!isAgentId(agentIdRaw)) return { answer: null, question: null, error: "Unknown advisor." };

  const question = String(formData.get("question") ?? "").trim();
  if (!question) return { answer: null, question: null, error: "Enter a question." };
  if (question.length > 500) return { answer: null, question, error: "Keep questions under 500 characters." };

  const { companyId } = await requireCompanySession();
  try {
    const answer = await askAdvisor(companyId, agentIdRaw, question);
    return { answer, question, error: null };
  } catch (e) {
    return { answer: null, question, error: e instanceof Error ? e.message : "Could not get an answer." };
  }
}
