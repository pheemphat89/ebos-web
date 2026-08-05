/**
 * The five recommendations the PSI report exists to produce.
 *
 * Pure and shared with the client, for the same reason as the week
 * arithmetic: the grid colours a row and the summary counts it, and they
 * must reach the same verdict from the same inputs.
 */

export type PsiStatus = "order_now" | "order_soon" | "ok" | "over" | "expire_soon";

export const PSI_STATUSES: readonly PsiStatus[] = [
  "order_now",
  "order_soon",
  "ok",
  "over",
  "expire_soon",
];

/**
 * The KPI a category is judged against. Thresholds are weeks of cover —
 * stock divided by how fast it sells — because a unit count means nothing
 * without a rate: 40 in stock is four months for one product and two days
 * for another.
 */
export interface PsiKpi {
  minCoverWeeks: number;
  targetCoverWeeks: number;
  overCoverWeeks: number;
  expAlertDays: number;
}

export const DEFAULT_KPI: PsiKpi = {
  minCoverWeeks: 2,
  targetCoverWeeks: 4,
  overCoverWeeks: 10,
  expAlertDays: 60,
};

export interface PsiStatusInput {
  /** Projected stock on hand at the end of the week being judged. */
  stock: number;
  /** Trailing average units sold per week. Zero for a product that never sells. */
  avgWeeklySale: number;
  /** Product EXP date, ISO, or null when the product does not expire. */
  exp: string | null;
  today: string;
  kpi: PsiKpi;
}

export interface PsiVerdict {
  status: PsiStatus;
  /**
   * Weeks of stock remaining. Infinity when nothing sells — a real answer,
   * not a missing one, and the reason the Over band is expressed as an
   * upper bound rather than a range.
   */
  coverWeeks: number;
  /** Units to order to reach the target cover. Zero unless ordering is advised. */
  suggestedOrderQty: number;
  /** Days until EXP; null when there is no EXP date. Negative once past. */
  daysToExpiry: number | null;
}

const DAY_MS = 86_400_000;

function daysBetween(fromIso: string, toIso: string): number {
  const at = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((at(toIso) - at(fromIso)) / DAY_MS);
}

/**
 * Judges one product.
 *
 * Order of the tests is the whole design:
 *
 * 1. EXPIRE SOON wins outright. Stock that will not survive to be sold is
 *    not cover, and a product that reads "Order Soon" while its shelf life
 *    runs out invites the buyer to double the write-off. The action needed
 *    is to move or discount what is already there, which is a different
 *    action from ordering, so it gets its own status rather than a badge
 *    on top of one.
 *
 * 2. OUT OF STOCK is Order Now regardless of cover arithmetic — dividing
 *    zero stock by a sales rate gives zero cover, which happens to land in
 *    the right band, but only by accident. Saying so explicitly means the
 *    rule survives someone later changing min_cover_weeks to zero.
 *
 * 3. The three cover bands, low to high. They are checked in order and the
 *    database constrains them to be ordered, so exactly one can match.
 *
 * A product that neither sells nor has stock is OK, not Order Now. There
 * is nothing to fix: no demand went unmet.
 */
export function judge(input: PsiStatusInput): PsiVerdict {
  const { stock, avgWeeklySale, exp, today, kpi } = input;

  const daysToExpiry = exp ? daysBetween(today, exp) : null;

  const coverWeeks =
    avgWeeklySale > 0 ? stock / avgWeeklySale : stock > 0 ? Number.POSITIVE_INFINITY : 0;

  // Reaching target cover is the goal, so the shortfall is measured
  // against target rather than against the threshold that triggered the
  // alert — ordering just enough to clear the Order Now line puts the
  // product straight back into Order Soon.
  const toTarget = Math.max(0, Math.ceil(avgWeeklySale * kpi.targetCoverWeeks - stock));

  if (daysToExpiry !== null && stock > 0 && daysToExpiry <= kpi.expAlertDays) {
    return { status: "expire_soon", coverWeeks, suggestedOrderQty: 0, daysToExpiry };
  }

  if (stock <= 0) {
    return avgWeeklySale > 0
      ? { status: "order_now", coverWeeks: 0, suggestedOrderQty: toTarget, daysToExpiry }
      : { status: "ok", coverWeeks: 0, suggestedOrderQty: 0, daysToExpiry };
  }

  if (coverWeeks < kpi.minCoverWeeks) {
    return { status: "order_now", coverWeeks, suggestedOrderQty: toTarget, daysToExpiry };
  }
  if (coverWeeks < kpi.targetCoverWeeks) {
    return { status: "order_soon", coverWeeks, suggestedOrderQty: toTarget, daysToExpiry };
  }
  if (coverWeeks > kpi.overCoverWeeks) {
    return { status: "over", coverWeeks, suggestedOrderQty: 0, daysToExpiry };
  }
  return { status: "ok", coverWeeks, suggestedOrderQty: 0, daysToExpiry };
}

/**
 * Colours and wording. Held next to the rules rather than in the
 * component, so the summary counters, the row badges and the legend can
 * never drift apart.
 */
export const STATUS_STYLE: Record<
  PsiStatus,
  { bg: string; color: string; label: { en: string; th: string } }
> = {
  order_now: { bg: "#fee2e2", color: "#b91c1c", label: { en: "Order Now!", th: "สั่งด่วน!" } },
  order_soon: { bg: "#fef9c3", color: "#a16207", label: { en: "Order Soon", th: "ควรสั่งเร็วๆ นี้" } },
  ok: { bg: "#dcfce7", color: "#15803d", label: { en: "OK", th: "ปกติ" } },
  over: { bg: "#e0e7ff", color: "#4338ca", label: { en: "Over", th: "สต็อกเกิน" } },
  expire_soon: { bg: "#ffedd5", color: "#c2410c", label: { en: "Expire Soon", th: "ใกล้หมดอายุ" } },
};

export function statusLabel(status: PsiStatus, lang: "en" | "th"): string {
  return STATUS_STYLE[status].label[lang];
}
