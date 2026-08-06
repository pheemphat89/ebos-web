import { Badge } from "@/components/shared/Badge";
import type { CustomerStatus } from "@/features/analysis/types/analysis-behaviour";
import type { Lang } from "@/lib/i18n";

const LABEL: Record<CustomerStatus, { en: string; th: string }> = {
  new: { en: "New", th: "ลูกค้าใหม่" },
  active: { en: "Active", th: "ลูกค้าประจำ" },
  lapsed: { en: "Lapsed", th: "หายไปนาน" },
};

/**
 * lapsed reads as "warning" rather than "danger": going quiet is worth a
 * look, not a verdict — a customer with a slow rhythm to begin with is
 * expected to have long gaps, and rhythmOf already accounts for that.
 */
const VARIANT: Record<CustomerStatus, "info" | "success" | "warning"> = {
  new: "info",
  active: "success",
  lapsed: "warning",
};

export function CustomerStatusBadge({ status, lang }: { status: CustomerStatus; lang: Lang }) {
  const th = lang === "th";
  return <Badge variant={VARIANT[status]}>{th ? LABEL[status].th : LABEL[status].en}</Badge>;
}
