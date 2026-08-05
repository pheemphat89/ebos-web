/**
 * What happened to a delivery, and what to do about it.
 *
 * Pure and shared: the service renders these verdicts, the receiving
 * action stores the one it derives, and the browser recomputes them as a
 * clerk types quantities in. Three callers, one definition — the point
 * being that the status shown while counting boxes is the status that
 * ends up on the document.
 */

import type { ReceiveStatus } from "@/database/types/database.types";

/** Per line: how what arrived compares with what was ordered. */
export type LineVariance = "pending" | "exact" | "short" | "over";

export interface ReceivedLine {
  ordered: number;
  received: number;
}

export function varianceOf({ ordered, received }: ReceivedLine): LineVariance {
  if (received <= 0) return "pending";
  if (received > ordered) return "over";
  if (received < ordered) return "short";
  return "exact";
}

/**
 * The overall state of the delivery.
 *
 * PARTIAL AND SHORT ARE NOT THE SAME THING, and the difference is a
 * decision rather than an observation. Both mean less arrived than was
 * ordered; partial means the balance is still expected, short means
 * somebody has decided to stop waiting and close the order at what came.
 * No arithmetic can tell those apart, which is why `closing` is an
 * argument — it is the receiving clerk answering the question.
 *
 * Over beats short when a delivery manages both: a supplier who sent 12
 * of one item and 3 of another against 10 and 5 has an over-delivery to
 * settle, and that needs a decision (keep and pay, or send back) where a
 * shortfall only needs chasing.
 */
export function deriveReceiveStatus(lines: readonly ReceivedLine[], closing = false): ReceiveStatus {
  if (lines.length === 0) return "not_received";

  const variances = lines.map(varianceOf);

  if (variances.every((v) => v === "pending")) return "not_received";
  if (variances.some((v) => v === "over")) return "over";
  if (variances.every((v) => v === "exact")) return "complete";
  return closing ? "short" : "partial";
}

/**
 * What the person looking at this line is supposed to do next.
 *
 * A status that names a problem without naming the response leaves every
 * reader to invent one, and they will not all invent the same one.
 */
export function nextAction(variance: LineVariance, lang: "en" | "th"): string | null {
  const th = lang === "th";
  switch (variance) {
    case "pending":
      return th ? "ยังไม่ได้รับ — ติดตามกับซัพพลายเออร์" : "Nothing received — chase the supplier.";
    case "short":
      return th
        ? "รับไม่ครบ — ติดตามส่วนที่ขาด หรือปิดใบสั่งซื้อตามจำนวนที่ได้รับ"
        : "Short — chase the balance, or close the order at what arrived.";
    case "over":
      return th
        ? "รับเกิน — ตัดสินใจว่าจะรับไว้และจ่ายเพิ่ม หรือส่งคืนส่วนเกิน"
        : "Over-delivered — keep and pay for the excess, or return it.";
    case "exact":
      return null;
  }
}

/**
 * The next number in the PO-YYYY-NNNN or RET-YYYY-NNNN series.
 *
 * Here rather than in an action so the Purchase screen and the PSI draft
 * flow cannot invent two different schemes for the same series, and here
 * rather than in the service because the service is `server-only` and
 * this is a pure string function that ought to be testable without a
 * database.
 *
 * Read-then-write is a race: two buyers creating at the same instant
 * would compute the same number and the second insert would fail on the
 * unique index. That failure is the safe outcome — it rejects the
 * duplicate rather than creating one — and this is a screen used by one
 * buyer at a time. If document creation ever becomes concurrent, move
 * the numbering into Postgres.
 *
 * A number from a different year or a different series resets the count,
 * which is what makes each series independent and each January start
 * again at one.
 */
export function nextDocumentNo(prefix: string, latest: string | undefined, year: string): string {
  const head = `${prefix}-${year}-`;
  const seq = latest?.startsWith(head) ? Number(latest.slice(head.length)) : 0;
  // Number("XXXX") is NaN, and NaN + 1 would print as "PO-2026-NaN".
  const next = Number.isFinite(seq) ? seq + 1 : 1;
  return `${head}${String(next).padStart(4, "0")}`;
}

export const PO_STATUSES = ["draft", "ordered", "closed", "cancelled"] as const;
export const RECEIVE_STATUSES = ["not_received", "partial", "complete", "over", "short"] as const;

export const RETURN_REASONS = [
  { value: "damaged", en: "Damaged", th: "ชำรุด" },
  { value: "wrong_item", en: "Wrong item", th: "ส่งผิดรายการ" },
  { value: "quality", en: "Quality problem", th: "คุณภาพไม่ผ่าน" },
  { value: "expired", en: "Expired or short shelf life", th: "หมดอายุ / อายุสั้นเกินไป" },
  { value: "over_delivery", en: "Over-delivery", th: "ส่งเกินจำนวน" },
  { value: "other", en: "Other", th: "อื่นๆ" },
] as const;

export const RETURN_STATUSES = [
  { value: "raised", en: "Raised", th: "แจ้งแล้ว" },
  { value: "sent", en: "Sent back", th: "ส่งคืนแล้ว" },
  { value: "credited", en: "Credited", th: "ได้รับเครดิต" },
  { value: "rejected", en: "Rejected", th: "ถูกปฏิเสธ" },
] as const;
