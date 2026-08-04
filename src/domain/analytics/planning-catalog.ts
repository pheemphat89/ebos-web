/** Same pattern as report-catalog.ts, for the Planning (Budget) left-nav layer. */

export interface PlanningItemDef {
  slug: string;
  labelEn: string;
  labelTh: string;
  href?: string;
}

export const PLANNING_CATALOG: readonly PlanningItemDef[] = [
  { slug: "budget", labelEn: "Budget", labelTh: "งบประมาณ" },
  { slug: "forecast", labelEn: "Forecast", labelTh: "พยากรณ์", href: "/forecast" },
  { slug: "scenario", labelEn: "Scenario", labelTh: "สถานการณ์จำลอง" },
  { slug: "approval", labelEn: "Approval", labelTh: "การอนุมัติ" },
] as const;

export function getPlanningItem(slug: string): PlanningItemDef | undefined {
  return PLANNING_CATALOG.find((p) => p.slug === slug);
}
