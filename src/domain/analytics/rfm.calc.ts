/**
 * Domain layer: RFM scoring. Pure, zero I/O.
 *
 * Recency, Frequency and Monetary are each scored 1–5 by where a customer
 * falls in this company's own distribution, not against fixed thresholds —
 * "spent a lot" only means anything relative to the rest of the book, and
 * a fixed baht cut-off would be wrong for every company but one.
 *
 * Scores use rank percentiles rather than equal-width buckets so the
 * scale still separates customers when spend is heavily skewed, which it
 * almost always is. Ties receive identical scores: two customers with the
 * same spend must never land in different segments.
 */

export interface RfmInput {
  customerId: string;
  memberId: string | null;
  name: string;
  /** ISO date of the customer's most recent fulfilled order. */
  lastOrderDate: string;
  orderCount: number;
  monetaryExVat: number;
}

export type RfmSegmentKey =
  | "champions"
  | "loyal"
  | "potential_loyalist"
  | "new"
  | "promising"
  | "need_attention"
  | "at_risk"
  | "cannot_lose"
  | "hibernating"
  | "lost";

export interface RfmSegment {
  key: RfmSegmentKey;
  labelEn: string;
  labelTh: string;
  /** What to actually do about this group. */
  actionEn: string;
  actionTh: string;
}

export interface RfmScoredCustomer extends RfmInput {
  recencyDays: number;
  recencyScore: number;
  frequencyScore: number;
  monetaryScore: number;
  segment: RfmSegment;
}

export const RFM_SEGMENTS: Record<RfmSegmentKey, RfmSegment> = {
  champions: {
    key: "champions",
    labelEn: "Champions",
    labelTh: "ลูกค้าชั้นยอด",
    actionEn: "Bought recently, buy often, spend most. Reward them and ask for referrals.",
    actionTh: "ซื้อล่าสุด ซื้อบ่อย และใช้จ่ายสูงสุด ควรให้สิทธิพิเศษและขอการบอกต่อ",
  },
  loyal: {
    key: "loyal",
    labelEn: "Loyal",
    labelTh: "ลูกค้าประจำ",
    actionEn: "Buy regularly. Upsell higher-value products and keep them engaged.",
    actionTh: "ซื้อสม่ำเสมอ ควรเสนอสินค้าราคาสูงขึ้นและรักษาความสัมพันธ์",
  },
  potential_loyalist: {
    key: "potential_loyalist",
    labelEn: "Potential loyalist",
    labelTh: "มีแนวโน้มเป็นลูกค้าประจำ",
    actionEn: "Recent buyers with a few orders. A membership or bundle offer can lock them in.",
    actionTh: "เพิ่งซื้อและเริ่มซื้อซ้ำ ควรเสนอสมาชิกหรือเซ็ตสินค้าเพื่อรักษาไว้",
  },
  new: {
    key: "new",
    labelEn: "New customers",
    labelTh: "ลูกค้าใหม่",
    actionEn: "Bought once, very recently. Onboarding and a second-purchase nudge matter most.",
    actionTh: "เพิ่งซื้อครั้งแรก ควรดูแลหลังการขายและกระตุ้นให้ซื้อครั้งที่สอง",
  },
  promising: {
    key: "promising",
    labelEn: "Promising",
    labelTh: "น่าจับตา",
    actionEn: "Recent, low spend so far. Build awareness of the rest of the range.",
    actionTh: "ซื้อไม่นานนี้แต่ยอดยังน้อย ควรแนะนำสินค้ากลุ่มอื่นให้รู้จัก",
  },
  need_attention: {
    key: "need_attention",
    labelEn: "Need attention",
    labelTh: "ต้องดูแล",
    actionEn: "Above-average value but slipping. A time-limited offer works here.",
    actionTh: "มูลค่าสูงกว่าค่าเฉลี่ยแต่เริ่มห่างหาย ควรใช้ข้อเสนอจำกัดเวลา",
  },
  at_risk: {
    key: "at_risk",
    labelEn: "At risk",
    labelTh: "เสี่ยงจะหาย",
    actionEn: "Spent well, bought often, but not lately. Reach out personally before they go.",
    actionTh: "เคยซื้อบ่อยและใช้จ่ายดี แต่หายไปนาน ควรติดต่อเป็นรายบุคคลก่อนจะเสียไป",
  },
  cannot_lose: {
    key: "cannot_lose",
    labelEn: "Can't lose them",
    labelTh: "ห้ามเสียเด็ดขาด",
    actionEn: "Your biggest spenders have gone quiet. Win them back — this is the costliest group to lose.",
    actionTh: "ลูกค้าที่ใช้จ่ายสูงสุดเงียบหายไป ควรเร่งดึงกลับ เพราะเสียกลุ่มนี้แล้วกระทบมากที่สุด",
  },
  hibernating: {
    key: "hibernating",
    labelEn: "Hibernating",
    labelTh: "หลับใหล",
    actionEn: "Low value and long inactive. Worth one low-cost reactivation attempt.",
    actionTh: "มูลค่าต่ำและห่างหายนาน ควรลองกระตุ้นกลับด้วยต้นทุนต่ำสักครั้ง",
  },
  lost: {
    key: "lost",
    labelEn: "Lost",
    labelTh: "หายไปแล้ว",
    actionEn: "Lowest scores across the board. Do not spend much here.",
    actionTh: "คะแนนต่ำทุกด้าน ไม่ควรลงทุนกับกลุ่มนี้มาก",
  },
};

/**
 * Rank-percentile score from 1–5. Equal values always score equally,
 * achieved by scoring each distinct value at the midpoint of the rank
 * range it occupies.
 */
function quintileScores(values: number[]): number[] {
  const n = values.length;
  if (n === 0) return [];
  if (n === 1) return [3];

  const sorted = [...values].sort((a, b) => a - b);
  const bounds = new Map<number, { less: number; lessEqual: number }>();
  let i = 0;
  while (i < sorted.length) {
    const value = sorted[i]!;
    let j = i;
    while (j < sorted.length && sorted[j] === value) j++;
    bounds.set(value, { less: i, lessEqual: j });
    i = j;
  }

  return values.map((value) => {
    const { less, lessEqual } = bounds.get(value)!;
    const percentile = (less + lessEqual) / (2 * n);
    return Math.min(5, Math.max(1, Math.ceil(percentile * 5)));
  });
}

function segmentFor(recency: number, frequency: number, monetary: number): RfmSegment {
  const engagement = Math.round((frequency + monetary) / 2);

  if (recency >= 4 && engagement >= 4) return RFM_SEGMENTS.champions;
  if (recency >= 3 && engagement >= 4) return RFM_SEGMENTS.loyal;
  if (recency >= 4 && engagement === 3) return RFM_SEGMENTS.potential_loyalist;
  if (recency === 5 && frequency <= 2) return RFM_SEGMENTS.new;
  if (recency === 4 && engagement <= 2) return RFM_SEGMENTS.promising;
  if (recency === 3) return RFM_SEGMENTS.need_attention;
  // Below here the customer has gone quiet; how much it matters depends
  // entirely on what they were worth while active.
  if (recency <= 2 && monetary === 5) return RFM_SEGMENTS.cannot_lose;
  if (recency <= 2 && engagement >= 3) return RFM_SEGMENTS.at_risk;
  if (recency === 1 && engagement === 1) return RFM_SEGMENTS.lost;
  return RFM_SEGMENTS.hibernating;
}

/**
 * `asOf` is passed in rather than read from the clock so the calculation
 * stays pure and a report can be reproduced for any date.
 */
export function scoreRfm(customers: RfmInput[], asOf: Date): RfmScoredCustomer[] {
  if (customers.length === 0) return [];

  const asOfMs = asOf.getTime();
  const recencyDays = customers.map((c) => {
    const days = (asOfMs - new Date(`${c.lastOrderDate}T00:00:00Z`).getTime()) / 86_400_000;
    return Math.max(0, Math.floor(days));
  });

  // Recency is inverted: fewer days since the last order is better, so the
  // negated value is scored and a recent buyer lands in the top quintile.
  const recencyScores = quintileScores(recencyDays.map((d) => -d));
  const frequencyScores = quintileScores(customers.map((c) => c.orderCount));
  const monetaryScores = quintileScores(customers.map((c) => c.monetaryExVat));

  return customers.map((c, i) => ({
    ...c,
    recencyDays: recencyDays[i]!,
    recencyScore: recencyScores[i]!,
    frequencyScore: frequencyScores[i]!,
    monetaryScore: monetaryScores[i]!,
    segment: segmentFor(recencyScores[i]!, frequencyScores[i]!, monetaryScores[i]!),
  }));
}
