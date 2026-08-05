import type { LineVariance } from "../types/receiving";
import type { PoStatus, PurchaseReturnStatus, ReceiveStatus } from "@/database/types/database.types";

/**
 * Colours and wording for the purchasing screens.
 *
 * TWO STATUS SCALES, KEPT APART. po_status is the state of the document —
 * has it been sent, is it closed. receive_status is the state of the
 * goods. An ordered PO with nothing received and an ordered PO half
 * received are the same document in different warehouse realities, and
 * one combined column loses exactly the distinction the receiving clerk
 * acts on.
 *
 * Shared by the table, the filters and the detail sheet so a status never
 * reads one way in the list and another way when you open it.
 */

interface Style {
  bg: string;
  color: string;
  en: string;
  th: string;
}

export const PO_STATUS_STYLE: Record<PoStatus, Style> = {
  draft: { bg: "#f1f5f9", color: "#475569", en: "Draft", th: "ฉบับร่าง" },
  ordered: { bg: "#dbeafe", color: "#1d4ed8", en: "Ordered", th: "สั่งแล้ว" },
  closed: { bg: "#dcfce7", color: "#15803d", en: "Closed", th: "ปิดแล้ว" },
  cancelled: { bg: "#fee2e2", color: "#b91c1c", en: "Cancelled", th: "ยกเลิก" },
};

export const RECEIVE_STATUS_STYLE: Record<ReceiveStatus, Style> = {
  not_received: { bg: "#f1f5f9", color: "#475569", en: "Not received", th: "ยังไม่รับ" },
  partial: { bg: "#fef9c3", color: "#a16207", en: "Partial", th: "รับบางส่วน" },
  complete: { bg: "#dcfce7", color: "#15803d", en: "Complete", th: "รับครบ" },
  over: { bg: "#e0e7ff", color: "#4338ca", en: "Over-received", th: "รับเกิน" },
  short: { bg: "#ffedd5", color: "#c2410c", en: "Short", th: "รับขาด" },
};

export const RETURN_STATUS_STYLE: Record<PurchaseReturnStatus, Style> = {
  raised: { bg: "#fef9c3", color: "#a16207", en: "Raised", th: "แจ้งแล้ว" },
  sent: { bg: "#dbeafe", color: "#1d4ed8", en: "Sent back", th: "ส่งคืนแล้ว" },
  credited: { bg: "#dcfce7", color: "#15803d", en: "Credited", th: "ได้รับเครดิต" },
  rejected: { bg: "#fee2e2", color: "#b91c1c", en: "Rejected", th: "ถูกปฏิเสธ" },
};

export const VARIANCE_STYLE: Record<LineVariance, Style> = {
  pending: { bg: "#f1f5f9", color: "#475569", en: "Awaiting", th: "รอรับ" },
  exact: { bg: "#dcfce7", color: "#15803d", en: "Exact", th: "ครบพอดี" },
  short: { bg: "#ffedd5", color: "#c2410c", en: "Short", th: "ขาด" },
  over: { bg: "#e0e7ff", color: "#4338ca", en: "Over", th: "เกิน" },
};

export function label(style: Style, lang: "en" | "th"): string {
  return lang === "th" ? style.th : style.en;
}
