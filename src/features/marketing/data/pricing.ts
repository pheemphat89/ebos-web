import { PLAN_CATALOG } from "@/domain/plans/plan.catalog";
import type { PlanId } from "@/domain/plans/plan.types";
import type { Locale } from "@/lib/i18n/dictionary";

export interface PricingCardCopy {
  planId: PlanId;
  emoji: string;
  price: string;
  popular: boolean;
  ctaLabelEn: string;
  ctaLabelTh: string;
}

/**
 * Prices are marketing-only (illustrative, per PRD) — not modeled in the
 * domain layer since nothing server-side enforces them yet. Everything
 * else on the pricing cards (modules, agents, limits) is read live from
 * PLAN_CATALOG so this page can never drift from what a plan actually
 * unlocks.
 */
export const PRICING_COPY: readonly PricingCardCopy[] = [
  { planId: "ant", emoji: "🐜", price: "฿990", popular: false, ctaLabelEn: "Start with Ant", ctaLabelTh: "เริ่มต้นกับ Ant" },
  { planId: "bee", emoji: "🐝", price: "฿2,990", popular: true, ctaLabelEn: "Start with Bee", ctaLabelTh: "เริ่มต้นกับ Bee" },
  { planId: "bever", emoji: "🦫", price: "Custom", popular: false, ctaLabelEn: "Contact sales", ctaLabelTh: "ติดต่อฝ่ายขาย" },
];

export function getPlanFeatureLines(planId: PlanId, locale: Locale): string[] {
  const plan = PLAN_CATALOG[planId];
  if (locale === "th") {
    return [
      `ปลดล็อก ${plan.modules.length} โมดูล`,
      `ที่ปรึกษา ${plan.agents.length} คน — ${plan.agents.map((a) => a.toUpperCase()).join(", ")}`,
      `${plan.limits.brands} แบรนด์ · ${plan.limits.users} ผู้ใช้ · ${plan.limits.branches} สาขา`,
    ];
  }
  return [
    `${plan.modules.length} modules unlocked`,
    `${plan.agents.length} advisor${plan.agents.length === 1 ? "" : "s"} — ${plan.agents.map((a) => a.toUpperCase()).join(", ")}`,
    `${plan.limits.brands} brand${plan.limits.brands === 1 ? "" : "s"} · ${plan.limits.users} users · ${plan.limits.branches} branches`,
  ];
}
