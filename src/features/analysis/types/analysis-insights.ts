/**
 * The findings a competent analyst would write up after reading the rest of
 * this screen, worked out in code.
 *
 * A normal report shows the numbers and leaves the reading to the reader.
 * That is fine when somebody has half an hour; it fails on a Tuesday
 * morning, because the figure that matters is rarely the one at the top,
 * and the ones that matter most are usually a difference between two
 * numbers on different cards.
 *
 * THREE RULES THIS ENGINE KEEPS, WHICH ARE WHAT SEPARATE IT FROM A
 * DASHBOARD THAT SIMPLY SHOUTS:
 *
 *   1. EVERY FINDING CARRIES A NUMBER IN BAHT. Ranking by money is the only
 *      ordering that survives contact with a real week: a 40% swing on a
 *      product nobody buys should not outrank four points of margin on the
 *      whole book, and any ranking by percentage puts it first.
 *   2. EVERY FINDING STATES ITS OWN EVIDENCE. The sentence and the figures
 *      behind it travel together, so a claim can be checked against the
 *      tables on the same page rather than believed.
 *   3. NOTHING IS INVENTED. Each finding is a threshold applied to a figure
 *      computed elsewhere in this module. There is no model here, no
 *      forecast, and no language generation -- so there is nothing that can
 *      produce a confident sentence about a number that does not exist.
 *
 * The wording is a template with real values substituted in. That is a
 * deliberate limit: it can only ever say things the arithmetic supports.
 */

import type { GpBridge, BasketPair, Retention, UpsellStep } from "./analysis-behaviour";
import type { MixRow, Totals } from "./analysis-math";

export type Severity = "risk" | "opportunity" | "watch";

export interface Finding {
  id: string;
  severity: Severity;
  /** One line, already substituted. */
  title: { en: string; th: string };
  /** The reasoning, and what to do about it. */
  detail: { en: string; th: string };
  /**
   * Baht at stake, used for ranking. Always a magnitude, never a signed
   * change -- a fall of 50,000 and a chance to win 50,000 deserve the same
   * place in the queue, and the severity says which is which.
   */
  money: number;
  /** Label/value pairs a reader can check against the tables below. */
  evidence: Array<{ label: { en: string; th: string }; value: string }>;
}

export interface InsightInput {
  current: Totals;
  prior: Totals;
  comparable: boolean;
  bridge: GpBridge | undefined;
  channels: MixRow[];
  customers: MixRow[];
  lossMakers: MixRow[];
  costMissing: MixRow[];
  pairs: BasketPair[];
  upsells: UpsellStep[];
  retention: Retention;
  periodDays: number;
  formatMoney: (n: number) => string;
  formatPercent: (ratio: number) => string;
  formatNumber: (n: number) => string;
}

/** Above this share of revenue, one customer stops being a customer and becomes a dependency. */
const CONCENTRATION_LIMIT = 0.25;
/** Discounting above this share of list value is a pricing decision, not a promotion. */
const DISCOUNT_LIMIT = 0.1;
/** Margin movement below this is noise on most books. Points, not percent. */
const MARGIN_MOVE_LIMIT = 0.02;

export function findingsOf(input: InsightInput): Finding[] {
  const {
    current,
    prior,
    comparable,
    bridge,
    channels,
    customers,
    lossMakers,
    costMissing,
    pairs,
    upsells,
    retention,
    formatMoney,
    formatPercent,
    formatNumber,
  } = input;

  const found: Finding[] = [];

  // --- Why gross profit moved ----------------------------------------
  // The headline finding when there is a prior period to compare against,
  // because it reframes every other number on the page.
  if (bridge && comparable && Math.abs(bridge.change) > 0) {
    const parts = [
      { key: "volume" as const, value: bridge.volume },
      { key: "price" as const, value: bridge.price },
      { key: "cost" as const, value: bridge.cost },
    ].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

    const driver = parts[0];
    const fell = bridge.change < 0;
    const driverName = {
      volume: { en: "how much was sold", th: "ปริมาณที่ขายได้" },
      price: { en: "what each unit realised", th: "ราคาที่ขายได้ต่อหน่วย" },
      cost: { en: "what each unit cost", th: "ต้นทุนต่อหน่วย" },
    }[driver.key];

    found.push({
      id: "gp-bridge",
      severity: fell ? "risk" : "opportunity",
      title: {
        en: `Gross profit ${fell ? "fell" : "rose"} ${formatMoney(Math.abs(bridge.change))}, mostly from ${driverName.en}`,
        th: `กำไรขั้นต้น${fell ? "ลดลง" : "เพิ่มขึ้น"} ${formatMoney(Math.abs(bridge.change))} สาเหตุหลักคือ${driverName.th}`,
      },
      detail: {
        en: `Splitting the change three ways: ${formatMoney(bridge.volume)} from volume, ${formatMoney(bridge.price)} from realised price, ${formatMoney(bridge.cost)} from unit cost. The three add back to the change exactly. Units went ${formatNumber(bridge.priorUnits)} to ${formatNumber(bridge.currentUnits)}, price per unit ${formatMoney(bridge.priorPricePerUnit)} to ${formatMoney(bridge.currentPricePerUnit)}, cost per unit ${formatMoney(bridge.priorCostPerUnit)} to ${formatMoney(bridge.currentCostPerUnit)}. A shift towards cheaper products shows up in the price effect even when nothing was repriced, so check the category table before reading it as a discount.`,
        th: `แยกการเปลี่ยนแปลงเป็นสามส่วน: ${formatMoney(bridge.volume)} จากปริมาณ, ${formatMoney(bridge.price)} จากราคาที่ขายได้, ${formatMoney(bridge.cost)} จากต้นทุนต่อหน่วย ทั้งสามรวมกลับได้พอดี จำนวนหน่วย ${formatNumber(bridge.priorUnits)} → ${formatNumber(bridge.currentUnits)}, ราคาต่อหน่วย ${formatMoney(bridge.priorPricePerUnit)} → ${formatMoney(bridge.currentPricePerUnit)}, ต้นทุนต่อหน่วย ${formatMoney(bridge.priorCostPerUnit)} → ${formatMoney(bridge.currentCostPerUnit)} · ถ้าสัดส่วนขายเปลี่ยนไปทางสินค้าราคาถูกลง ผลจะไปโผล่ที่ส่วน "ราคา" ทั้งที่ไม่ได้ลดราคา ให้ดูตารางหมวดสินค้าประกอบก่อนสรุปว่าเป็นการลดราคา`,
      },
      money: Math.abs(bridge.change),
      evidence: [
        { label: { en: "Volume effect", th: "ผลจากปริมาณ" }, value: formatMoney(bridge.volume) },
        { label: { en: "Price effect", th: "ผลจากราคา" }, value: formatMoney(bridge.price) },
        { label: { en: "Cost effect", th: "ผลจากต้นทุน" }, value: formatMoney(bridge.cost) },
      ],
    });
  }

  // --- Margin drift, when the bridge is unavailable --------------------
  if (
    comparable &&
    current.grossMargin !== undefined &&
    prior.grossMargin !== undefined &&
    Math.abs(current.grossMargin - prior.grossMargin) >= MARGIN_MOVE_LIMIT
  ) {
    const move = current.grossMargin - prior.grossMargin;
    // What that drift is worth at today's revenue -- the number that makes
    // "two points" mean something.
    const worth = Math.abs(move) * current.goodsRevenueExVat;
    found.push({
      id: "margin-drift",
      severity: move < 0 ? "risk" : "opportunity",
      title: {
        en: `Gross margin ${move < 0 ? "down" : "up"} ${(Math.abs(move) * 100).toFixed(1)} points, worth ${formatMoney(worth)} at this revenue`,
        th: `อัตรากำไรขั้นต้น${move < 0 ? "ลดลง" : "เพิ่มขึ้น"} ${(Math.abs(move) * 100).toFixed(1)} จุด คิดเป็น ${formatMoney(worth)} ที่ยอดขายเท่านี้`,
      },
      detail: {
        en: `${formatPercent(prior.grossMargin)} in the prior period against ${formatPercent(current.grossMargin)} now. Percentage points are hard to feel, so this is what the same movement is worth in cash against the current period's goods revenue.`,
        th: `ช่วงก่อน ${formatPercent(prior.grossMargin)} ช่วงนี้ ${formatPercent(current.grossMargin)} · จุดเปอร์เซ็นต์รู้สึกยาก ตัวเลขนี้จึงแปลงกลับเป็นเงินที่ยอดขายสินค้าของช่วงนี้`,
      },
      money: worth,
      evidence: [
        { label: { en: "Prior margin", th: "อัตรากำไรช่วงก่อน" }, value: formatPercent(prior.grossMargin) },
        { label: { en: "This period", th: "ช่วงนี้" }, value: formatPercent(current.grossMargin) },
      ],
    });
  }

  // --- Selling below cost ----------------------------------------------
  if (lossMakers.length > 0) {
    const lost = lossMakers.reduce((sum, p) => sum + Math.abs(Math.min(0, p.grossProfit)), 0);
    const worst = lossMakers[0];
    found.push({
      id: "loss-makers",
      severity: "risk",
      title: {
        en: `${formatNumber(lossMakers.length)} product${lossMakers.length === 1 ? "" : "s"} sold at or below cost, giving up ${formatMoney(lost)}`,
        th: `มีสินค้า ${formatNumber(lossMakers.length)} รายการขายต่ำกว่าทุน เสียไป ${formatMoney(lost)}`,
      },
      detail: {
        en: `Worst is ${worst.label} at ${formatMoney(worst.grossProfit)} across ${formatNumber(worst.units)} units. This is measured after discounts, so a product can be priced correctly and still land here through promotion. Check whether the discount was intended before changing the price.`,
        th: `หนักสุดคือ ${worst.label} ที่ ${formatMoney(worst.grossProfit)} จาก ${formatNumber(worst.units)} หน่วย · ตัวเลขนี้คิดหลังหักส่วนลดแล้ว สินค้าที่ตั้งราคาถูกต้องก็มาอยู่ตรงนี้ได้ถ้าลดราคาแรงเกิน ให้ตรวจก่อนว่าส่วนลดนั้นตั้งใจหรือไม่ ก่อนจะไปแก้ราคา`,
      },
      money: lost,
      evidence: [
        { label: { en: "Products", th: "จำนวนรายการ" }, value: formatNumber(lossMakers.length) },
        { label: { en: "Worst", th: "หนักสุด" }, value: `${worst.label} · ${formatMoney(worst.grossProfit)}` },
      ],
    });
  }

  // --- Revenue whose margin is unknowable ------------------------------
  if (costMissing.length > 0) {
    const revenue = costMissing.reduce((sum, p) => sum + p.revenueExVat, 0);
    const share = current.goodsRevenueExVat > 0 ? revenue / current.goodsRevenueExVat : 0;
    found.push({
      id: "cost-missing",
      severity: "watch",
      title: {
        en: `${formatMoney(revenue)} of revenue has no cost recorded — ${formatPercent(share)} of the period`,
        th: `รายได้ ${formatMoney(revenue)} ไม่มีต้นทุนบันทึกไว้ — คิดเป็น ${formatPercent(share)} ของช่วงนี้`,
      },
      detail: {
        en: `${formatNumber(costMissing.length)} product${costMissing.length === 1 ? "" : "s"} sold with no cost on the line, so their margin is unknown rather than total. Every margin figure on this page excludes them, which means the real margin could be either side of what is shown. Set a standard cost on these products so the next period is complete.`,
        th: `มีสินค้า ${formatNumber(costMissing.length)} รายการที่ขายโดยไม่มีต้นทุนบนรายการ กำไรจึงยังไม่ทราบ ไม่ใช่ 100% · ตัวเลขอัตรากำไรทุกตัวในหน้านี้ไม่ได้นับสินค้าเหล่านี้ อัตรากำไรจริงจึงอาจสูงหรือต่ำกว่าที่แสดง ให้ตั้งต้นทุนมาตรฐานให้สินค้าเหล่านี้ เพื่อให้ช่วงถัดไปครบถ้วน`,
      },
      money: revenue,
      evidence: [
        { label: { en: "Products", th: "จำนวนรายการ" }, value: formatNumber(costMissing.length) },
        { label: { en: "Share of revenue", th: "สัดส่วนของรายได้" }, value: formatPercent(share) },
      ],
    });
  }

  // --- Discount leakage -------------------------------------------------
  if (current.discounts.shareOfGross !== undefined && current.discounts.shareOfGross >= DISCOUNT_LIMIT) {
    const priorShare = prior.discounts.shareOfGross;
    const rising = priorShare !== undefined && current.discounts.shareOfGross > priorShare;
    found.push({
      id: "discount-leakage",
      severity: "risk",
      title: {
        en: `${formatPercent(current.discounts.shareOfGross)} of list value given away — ${formatMoney(current.discounts.total)}`,
        th: `ส่วนลดคิดเป็น ${formatPercent(current.discounts.shareOfGross)} ของราคาเต็ม — ${formatMoney(current.discounts.total)}`,
      },
      detail: {
        en: `Coupon ${formatMoney(current.discounts.coupon)}, platform ${formatMoney(current.discounts.platform)}, member ${formatMoney(current.discounts.member)}, points ${formatMoney(current.discounts.point)}.${priorShare !== undefined ? ` The prior period ran at ${formatPercent(priorShare)}, so this is ${rising ? "widening" : "narrowing"}.` : ""} This comes off the top line before any margin is worked out, so it lands on gross profit baht for baht.`,
        th: `คูปอง ${formatMoney(current.discounts.coupon)}, แพลตฟอร์ม ${formatMoney(current.discounts.platform)}, สมาชิก ${formatMoney(current.discounts.member)}, แต้ม ${formatMoney(current.discounts.point)}${priorShare !== undefined ? ` · ช่วงก่อนอยู่ที่ ${formatPercent(priorShare)} ถือว่า${rising ? "กว้างขึ้น" : "แคบลง"}` : ""} · ส่วนลดถูกหักออกจากรายได้ก่อนคำนวณกำไร จึงกระทบกำไรขั้นต้นบาทต่อบาท`,
      },
      money: current.discounts.total,
      evidence: [
        { label: { en: "Total given", th: "ส่วนลดรวม" }, value: formatMoney(current.discounts.total) },
        {
          label: { en: "Largest source", th: "แหล่งที่ใหญ่สุด" },
          value: largestDiscountSource(current, formatMoney),
        },
      ],
    });
  }

  // --- Customer concentration -------------------------------------------
  const topCustomer = customers[0];
  if (topCustomer && topCustomer.share >= CONCENTRATION_LIMIT) {
    found.push({
      id: "concentration",
      severity: "watch",
      title: {
        en: `${topCustomer.label} is ${formatPercent(topCustomer.share)} of goods revenue`,
        th: `${topCustomer.label} คิดเป็น ${formatPercent(topCustomer.share)} ของรายได้สินค้า`,
      },
      detail: {
        en: `${formatMoney(topCustomer.revenueExVat)} across ${formatNumber(topCustomer.orders)} order${topCustomer.orders === 1 ? "" : "s"}. That is revenue at risk in one relationship, not a sales success — if they leave, the gap is this size and it appears at once.`,
        th: `${formatMoney(topCustomer.revenueExVat)} จาก ${formatNumber(topCustomer.orders)} ออเดอร์ · นี่คือรายได้ที่ผูกกับความสัมพันธ์เดียว ไม่ใช่ผลงานการขาย ถ้าลูกค้ารายนี้หายไป ช่องว่างจะใหญ่เท่านี้และเกิดขึ้นทันที`,
      },
      money: topCustomer.revenueExVat,
      evidence: [
        { label: { en: "Revenue", th: "รายได้" }, value: formatMoney(topCustomer.revenueExVat) },
        { label: { en: "Share", th: "สัดส่วน" }, value: formatPercent(topCustomer.share) },
      ],
    });
  }

  // --- Channel margin spread ---------------------------------------------
  const costedChannels = channels.filter((c) => c.grossMargin !== undefined && c.revenueExVat > 0);
  if (costedChannels.length >= 2) {
    const best = costedChannels.reduce((a, b) => ((a.grossMargin ?? 0) >= (b.grossMargin ?? 0) ? a : b));
    const worst = costedChannels.reduce((a, b) => ((a.grossMargin ?? 0) <= (b.grossMargin ?? 0) ? a : b));
    const spread = (best.grossMargin ?? 0) - (worst.grossMargin ?? 0);
    if (spread >= MARGIN_MOVE_LIMIT * 2) {
      // What the weakest channel would have earned at the best channel's rate.
      const uplift = worst.revenueExVat * spread;
      found.push({
        id: "channel-spread",
        severity: "opportunity",
        title: {
          en: `${best.label} earns ${(spread * 100).toFixed(1)} points more than ${worst.label}`,
          th: `${best.label} ทำอัตรากำไรได้มากกว่า ${worst.label} อยู่ ${(spread * 100).toFixed(1)} จุด`,
        },
        detail: {
          en: `${formatPercent(best.grossMargin ?? 0)} against ${formatPercent(worst.grossMargin ?? 0)}. Moving ${worst.label}'s ${formatMoney(worst.revenueExVat)} onto the better rate would be worth ${formatMoney(uplift)} — an upper bound, since the gap is usually part fee structure and part product mix rather than something to be decided.`,
          th: `${formatPercent(best.grossMargin ?? 0)} เทียบกับ ${formatPercent(worst.grossMargin ?? 0)} · ถ้ายอด ${formatMoney(worst.revenueExVat)} ของ ${worst.label} ทำอัตรากำไรได้เท่าช่องทางที่ดีกว่า จะได้เพิ่ม ${formatMoney(uplift)} — เป็นเพดานบน เพราะส่วนต่างมักมาจากค่าธรรมเนียมและสัดส่วนสินค้าที่ต่างกัน ไม่ใช่สิ่งที่เลือกได้ทั้งหมด`,
        },
        money: uplift,
        evidence: [
          { label: { en: "Best", th: "ดีที่สุด" }, value: `${best.label} · ${formatPercent(best.grossMargin ?? 0)}` },
          { label: { en: "Weakest", th: "อ่อนที่สุด" }, value: `${worst.label} · ${formatPercent(worst.grossMargin ?? 0)}` },
        ],
      });
    }
  }

  // --- Cross-sell --------------------------------------------------------
  const pair = pairs[0];
  if (pair) {
    found.push({
      id: "cross-sell",
      severity: "opportunity",
      title: {
        en: `${pair.aLabel} and ${pair.bLabel} sell together ${pair.lift.toFixed(1)}x more than chance`,
        th: `${pair.aLabel} กับ ${pair.bLabel} ถูกซื้อคู่กันมากกว่าที่ควรจะเป็น ${pair.lift.toFixed(1)} เท่า`,
      },
      detail: {
        en: `${formatNumber(pair.both)} orders had both, which is ${formatPercent(pair.confidence)} of the ${formatNumber(pair.aOrders)} orders containing ${pair.aLabel}. The other ${formatNumber(pair.missed)} did not, and attaching ${pair.bLabel} to all of them would be worth about ${formatMoney(pair.opportunity)} in gross profit. That figure is a ceiling, not a forecast. Lift above 1 means the two are genuinely linked rather than both simply popular.`,
        th: `มี ${formatNumber(pair.both)} ออเดอร์ที่ซื้อทั้งคู่ คิดเป็น ${formatPercent(pair.confidence)} ของ ${formatNumber(pair.aOrders)} ออเดอร์ที่มี ${pair.aLabel} · อีก ${formatNumber(pair.missed)} ออเดอร์ไม่ได้ซื้อ ถ้าพ่วง ${pair.bLabel} ไปได้ทั้งหมดจะได้กำไรขั้นต้นเพิ่มราว ${formatMoney(pair.opportunity)} · ตัวเลขนี้เป็นเพดานบน ไม่ใช่การพยากรณ์ · ค่า lift เกิน 1 แปลว่าสองตัวนี้เกี่ยวข้องกันจริง ไม่ใช่แค่ขายดีทั้งคู่`,
      },
      money: pair.opportunity,
      evidence: [
        { label: { en: "Lift", th: "ค่า lift" }, value: `${pair.lift.toFixed(2)}x` },
        { label: { en: "Attach rate", th: "อัตราการพ่วง" }, value: formatPercent(pair.confidence) },
        { label: { en: "Orders with both", th: "ออเดอร์ที่ซื้อทั้งคู่" }, value: formatNumber(pair.both) },
      ],
    });
  }

  // --- Up-sell ------------------------------------------------------------
  const step = upsells[0];
  if (step) {
    found.push({
      id: "up-sell",
      severity: "opportunity",
      title: {
        en: `${step.toLabel} earns ${formatMoney(step.gapPerUnit)} more per unit than ${step.fromLabel}`,
        th: `${step.toLabel} ทำกำไรต่อหน่วยมากกว่า ${step.fromLabel} อยู่ ${formatMoney(step.gapPerUnit)}`,
      },
      detail: {
        en: `Both sit in ${step.categoryLabel}. ${formatNumber(step.customers)} customer${step.customers === 1 ? "" : "s"} bought ${formatNumber(step.units)} units of ${step.fromLabel} and have never bought ${step.toLabel} at all, so the swap is worth up to ${formatMoney(step.opportunity)}. The step-up is picked on gross profit per unit rather than on price — a dearer product that costs proportionally more to buy is not an upsell.`,
        th: `ทั้งคู่อยู่ในหมวด ${step.categoryLabel} · ลูกค้า ${formatNumber(step.customers)} รายซื้อ ${step.fromLabel} ไป ${formatNumber(step.units)} หน่วย และไม่เคยซื้อ ${step.toLabel} เลย การเปลี่ยนไปขายตัวที่ดีกว่าจึงมีมูลค่าได้ถึง ${formatMoney(step.opportunity)} · ตัวที่แนะนำเลือกจากกำไรต่อหน่วย ไม่ใช่จากราคา — สินค้าราคาแพงกว่าแต่ต้นทุนสูงตามไม่ถือเป็นการขายเพิ่ม`,
      },
      money: step.opportunity,
      evidence: [
        { label: { en: "Extra per unit", th: "กำไรเพิ่มต่อหน่วย" }, value: formatMoney(step.gapPerUnit) },
        { label: { en: "Units in scope", th: "หน่วยที่เข้าข่าย" }, value: formatNumber(step.units) },
        { label: { en: "Customers", th: "จำนวนลูกค้า" }, value: formatNumber(step.customers) },
      ],
    });
  }

  // --- Customers who have stopped ------------------------------------------
  if (retention.lapsed.length > 0) {
    const value = retention.lapsed.reduce((sum, c) => sum + c.lifetimeRevenueExVat, 0);
    const first = retention.lapsed[0];
    found.push({
      id: "lapsed",
      severity: "risk",
      title: {
        en: `${formatNumber(retention.lapsed.length)} repeat customer${retention.lapsed.length === 1 ? " is" : "s are"} overdue, worth ${formatMoney(value)} in past business`,
        th: `ลูกค้าประจำ ${formatNumber(retention.lapsed.length)} รายหายไปนานผิดปกติ เคยซื้อรวม ${formatMoney(value)}`,
      },
      detail: {
        en: `Each is measured against their own rhythm, not a flat cut-off: ${first.label} usually orders every ${formatNumber(first.typicalGapDays)} days and last ordered ${formatNumber(first.daysSince)} days ago, having spent ${formatMoney(first.lifetimeRevenueExVat)} over ${formatNumber(first.orders)} orders. A customer who buys weekly is a worry at three weeks; one who buys twice a year is not, and a single 90-day rule gets both wrong.`,
        th: `วัดจากจังหวะการซื้อของแต่ละรายเอง ไม่ใช่เกณฑ์ตายตัว: ${first.label} ปกติสั่งทุก ${formatNumber(first.typicalGapDays)} วัน แต่สั่งครั้งล่าสุดเมื่อ ${formatNumber(first.daysSince)} วันก่อน เคยซื้อรวม ${formatMoney(first.lifetimeRevenueExVat)} จาก ${formatNumber(first.orders)} ออเดอร์ · ลูกค้าที่ซื้อทุกสัปดาห์ หายไปสามสัปดาห์ถือว่าน่าห่วง แต่คนที่ซื้อปีละสองครั้งไม่ใช่ — เกณฑ์ 90 วันเดียวผิดทั้งสองแบบ`,
      },
      money: value,
      evidence: [
        { label: { en: "Customers", th: "จำนวนลูกค้า" }, value: formatNumber(retention.lapsed.length) },
        { label: { en: "Past revenue", th: "ยอดซื้อสะสม" }, value: formatMoney(value) },
      ],
    });
  }

  // Money orders the queue, because money is what makes one finding matter
  // more than another. Ties break towards risks: a loss already happening
  // outranks a gain that might.
  const rank: Record<Severity, number> = { risk: 0, opportunity: 1, watch: 2 };
  return found.sort((a, b) => b.money - a.money || rank[a.severity] - rank[b.severity]);
}

function largestDiscountSource(current: Totals, formatMoney: (n: number) => string): string {
  const sources: Array<[string, number]> = [
    ["Coupon", current.discounts.coupon],
    ["Platform", current.discounts.platform],
    ["Member", current.discounts.member],
    ["Points", current.discounts.point],
  ];
  const top = sources.reduce((a, b) => (a[1] >= b[1] ? a : b));
  return `${top[0]} · ${formatMoney(top[1])}`;
}
