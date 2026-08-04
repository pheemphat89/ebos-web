import type { AgentId } from "@/domain/plans/plan.types";
import type { Locale } from "@/lib/i18n/dictionary";

export interface AdvisorCopy {
  id: AgentId;
  role: string;
  domain: string;
  description: string;
}

/**
 * Marketing copy only — which agents a plan actually unlocks still comes
 * from PLAN_CATALOG (domain/plans). This list exists to describe what each
 * advisor does in plain language for people who haven't signed up yet.
 * `role` (CFO, CEO, ...) stays untranslated in both locales, same as the
 * dashboard sidebar — these are used as-is in Thai business contexts too.
 */
const ADVISOR_COPY_BY_LOCALE: Record<Locale, readonly AdvisorCopy[]> = {
  en: [
    { id: "cfo", role: "CFO", domain: "Finance", description: "P&L, balance sheet, margin and cash runway." },
    { id: "ceo", role: "CEO", domain: "Strategy", description: "Where growth is coming from, and where it's stalling." },
    { id: "cmo", role: "CMO", domain: "Marketing", description: "Ad performance, ROAS, and where budget is wasted." },
    { id: "coo", role: "COO", domain: "Operations", description: "Supply chain, fulfilment, warehouse efficiency." },
    { id: "cdo", role: "CDO", domain: "Data", description: "Keeps every source clean, mapped and in sync." },
    { id: "chro", role: "CHRO", domain: "People", description: "Headcount cost, performance, hiring timing." },
    { id: "cto", role: "CTO", domain: "Tech & security", description: "System health and data security posture." },
  ],
  th: [
    { id: "cfo", role: "CFO", domain: "การเงิน", description: "กำไรขาดทุน งบดุล อัตรากำไร และเงินสดคงเหลือ" },
    { id: "ceo", role: "CEO", domain: "กลยุทธ์", description: "การเติบโตมาจากไหน และตรงไหนที่กำลังชะลอตัว" },
    { id: "cmo", role: "CMO", domain: "การตลาด", description: "ประสิทธิภาพโฆษณา ROAS และงบที่ใช้ไม่คุ้มค่า" },
    { id: "coo", role: "COO", domain: "ปฏิบัติการ", description: "ซัพพลายเชน การจัดส่ง ประสิทธิภาพคลังสินค้า" },
    { id: "cdo", role: "CDO", domain: "ข้อมูล", description: "ดูแลข้อมูลทุกแหล่งให้สะอาด เชื่อมโยง และตรงกัน" },
    { id: "chro", role: "CHRO", domain: "บุคคล", description: "ต้นทุนพนักงาน ผลงาน และจังหวะการจ้างงาน" },
    { id: "cto", role: "CTO", domain: "เทคโนโลยี & ความปลอดภัย", description: "สถานะระบบและความปลอดภัยของข้อมูล" },
  ],
};

export function getAdvisorCopy(locale: Locale): readonly AdvisorCopy[] {
  return ADVISOR_COPY_BY_LOCALE[locale];
}
