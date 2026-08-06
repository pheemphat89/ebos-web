import { Badge } from "@/components/shared/Badge";
import type { CustomerLifecycle } from "../services/crm.service";
import type { Lang } from "@/lib/i18n";

const LABEL: Record<CustomerLifecycle, { en: string; th: string }> = {
  no_orders: { en: "Not purchased yet", th: "ยังไม่ซื้อ" },
  new: { en: "New", th: "ลูกค้าใหม่" },
  active: { en: "Active", th: "ลูกค้าประจำ" },
  lapsed: { en: "Lapsed", th: "หายไปนาน" },
};

/**
 * lapsed reads as "warning" rather than "danger": going quiet is worth a
 * look, not a verdict — a customer with a slow rhythm to begin with is
 * expected to have long gaps, and rhythmOf already accounts for that.
 */
const VARIANT: Record<CustomerLifecycle, "info" | "success" | "warning" | "neutral"> = {
  no_orders: "neutral",
  new: "info",
  active: "success",
  lapsed: "warning",
};

export function CustomerStatusBadge({ status, lang }: { status: CustomerLifecycle; lang: Lang }) {
  const th = lang === "th";
  return <Badge variant={VARIANT[status]}>{th ? LABEL[status].th : LABEL[status].en}</Badge>;
}
