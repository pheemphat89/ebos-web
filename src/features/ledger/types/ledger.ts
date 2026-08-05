/**
 * Receivables and payables: the rules, with no I/O.
 *
 * Pure so the browser can re-derive a status while somebody types a
 * payment amount, and the server can check the same rule before writing.
 */

import { ageingBucketOf, todayIso, type AgeingBucket } from "@/domain/period";
import type { LedgerKind, LedgerStatus } from "@/database/types/database.types";

export const LEDGER_KINDS: readonly LedgerKind[] = ["ar", "ap"];

export const LEDGER_STATUSES: readonly LedgerStatus[] = [
  "open",
  "partial",
  "paid",
  "overdue",
  "void",
];

/**
 * What the numbers say the status is.
 *
 * NEVER read from the stored column when the two disagree — a document
 * marked `open` in March is `overdue` in August without anybody touching
 * it, and an ageing report built on the stored value would show a clean
 * book made entirely of stale rows. The stored value is still displayed,
 * so a divergence is visible rather than silently corrected.
 *
 * `void` is the exception: it is a decision, not an observation. A voided
 * invoice with a zero payment is not "open", it is cancelled, and no
 * amount of arithmetic can work that out.
 */
export function deriveLedgerStatus(
  entry: { amount: number; paid_amount: number; due_date: string; status: LedgerStatus },
  today = todayIso()
): LedgerStatus {
  if (entry.status === "void") return "void";

  // Rounded to satang before comparing: an invoice settled by three
  // transfers can land a hundredth of a baht short through float addition,
  // and a book that never quite closes is worse than useless.
  const outstanding = Math.round((entry.amount - entry.paid_amount) * 100) / 100;

  if (outstanding <= 0) return "paid";
  if (entry.due_date < today) return "overdue";
  return entry.paid_amount > 0 ? "partial" : "open";
}

/**
 * Whether a document still owes money.
 *
 * Partial and overdue both count; paid and void do not. Written once
 * because "outstanding" appears in the summary, the ageing table, the
 * filter and the export, and four definitions of it would be four
 * different totals on one screen.
 */
export function isOutstanding(status: LedgerStatus): boolean {
  return status === "open" || status === "partial" || status === "overdue";
}

export function bucketOf(dueDate: string, status: LedgerStatus, today = todayIso()): AgeingBucket {
  return isOutstanding(status) ? ageingBucketOf(dueDate, today) : "current";
}

export const KIND_LABEL: Record<LedgerKind, { en: string; th: string }> = {
  ar: { en: "Receivable", th: "ลูกหนี้" },
  ap: { en: "Payable", th: "เจ้าหนี้" },
};

export const KIND_SHORT: Record<LedgerKind, { en: string; th: string }> = {
  ar: { en: "AR", th: "ลูกหนี้" },
  ap: { en: "AP", th: "เจ้าหนี้" },
};

export const STATUS_STYLE: Record<LedgerStatus, { bg: string; color: string; en: string; th: string }> = {
  open: { bg: "#eff6ff", color: "#1d4ed8", en: "Open", th: "ค้างชำระ" },
  partial: { bg: "#fef9c3", color: "#a16207", en: "Part paid", th: "จ่ายบางส่วน" },
  paid: { bg: "#dcfce7", color: "#15803d", en: "Paid", th: "ชำระแล้ว" },
  overdue: { bg: "#fee2e2", color: "#b91c1c", en: "Overdue", th: "เกินกำหนด" },
  void: { bg: "#f1f5f9", color: "#64748b", en: "Void", th: "ยกเลิก" },
};

/**
 * What to do about this document, in one line.
 *
 * The direction matters: an overdue receivable is somebody to chase, an
 * overdue payable is a supplier about to stop shipping. Same arithmetic,
 * opposite action, and a screen that shows only "Overdue" leaves the
 * reader to work out which.
 */
export function nextAction(
  kind: LedgerKind,
  status: LedgerStatus,
  daysOverdue: number,
  lang: "en" | "th"
): string | null {
  const th = lang === "th";

  switch (status) {
    case "overdue":
      return kind === "ar"
        ? th
          ? `เกินกำหนด ${daysOverdue} วัน — ติดตามทวงถาม`
          : `${daysOverdue} days late — chase the customer`
        : th
          ? `เกินกำหนด ${daysOverdue} วัน — จ่ายก่อนซัพพลายเออร์ระงับการส่ง`
          : `${daysOverdue} days late — pay before the supplier holds delivery`;
    case "partial":
      return kind === "ar"
        ? th
          ? "รับชำระบางส่วน — ติดตามส่วนที่เหลือ"
          : "Part paid — collect the balance"
        : th
          ? "จ่ายบางส่วน — ตั้งจ่ายส่วนที่เหลือ"
          : "Part paid — schedule the balance";
    case "open":
      return null;
    default:
      return null;
  }
}
