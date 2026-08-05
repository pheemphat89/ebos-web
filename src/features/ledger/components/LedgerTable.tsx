"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AGEING_LABEL } from "@/domain/period";
import { formatNumber, formatTHB } from "@/lib/format";
import { recordPaymentAction } from "../actions/ledger.actions";
import { idlePayment } from "../actions/state";
import { deriveLedgerStatus, KIND_SHORT, nextAction, STATUS_STYLE } from "../types/ledger";
import type { LedgerEntryView } from "../services/ledger.service";
import type { Lang } from "@/lib/i18n";

const PAGE_SIZE = 100;

/**
 * The book, one row per document.
 *
 * Tapping a row opens the payment panel for it. There is no "edit
 * invoice" — the amount belongs to the sales order or the purchase order
 * that raised it, and letting it be retyped here would let the ledger and
 * the document disagree with nothing to say which is right. What this
 * screen owns is the payment.
 */
export function LedgerTable({
  rows,
  lang,
  today,
  disabled,
  disabledReason,
}: {
  rows: LedgerEntryView[];
  lang: Lang;
  today: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = rows.slice(0, PAGE_SIZE);

  // Read from the freshly rendered list rather than held in state, so the
  // panel shows the new balance after a payment revalidates the page
  // instead of the snapshot taken when it was opened.
  const open = openId ? (rows.find((row) => row.id === openId) ?? null) : null;

  return (
    <>
      <div
        className="rounded-xl border overflow-hidden"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                {[
                  { label: th ? "ประเภท" : "Type", align: "left" },
                  { label: th ? "เลขที่" : "Doc no.", align: "left" },
                  { label: th ? "คู่ค้า" : "Counterparty", align: "left" },
                  { label: th ? "วันที่" : "Issued", align: "left" },
                  { label: th ? "ครบกำหนด" : "Due", align: "left" },
                  { label: th ? "จำนวน" : "Amount", align: "right" },
                  { label: th ? "ชำระแล้ว" : "Paid", align: "right" },
                  { label: th ? "คงค้าง" : "Outstanding", align: "right" },
                  { label: th ? "สถานะ" : "Status", align: "left" },
                ].map((head) => (
                  <th
                    key={head.label}
                    className={`px-3 py-2.5 text-xs font-semibold ${head.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {head.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                    {th ? "ไม่พบรายการที่ตรงกับตัวกรอง" : "Nothing matches these filters"}
                  </td>
                </tr>
              )}

              {shown.map((row) => {
                const style = STATUS_STYLE[row.derivedStatus];
                const outstanding = row.amount - row.paid_amount;
                return (
                  <tr
                    key={row.id}
                    onClick={() => setOpenId(row.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenId(row.id);
                      }
                    }}
                    className="border-t align-top cursor-pointer hover:bg-[var(--muted)] focus:bg-[var(--muted)] outline-none"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <td className="px-3 py-2.5 text-xs font-semibold" style={{ color: row.kind === "ar" ? "#059669" : "#d97706" }}>
                      {KIND_SHORT[row.kind][lang]}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--foreground)" }}>
                      {row.doc_no}
                      {row.sourceLabel && (
                        <div style={{ color: "var(--muted-foreground)" }}>← {row.sourceLabel}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                      {row.counterparty || "—"}
                      {row.channel && (
                        <div className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                          {row.channel}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {row.issue_date}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {row.due_date}
                      {row.derivedStatus === "overdue" && (
                        <div className="font-sans font-medium" style={{ color: "#b91c1c" }}>
                          +{formatNumber(row.daysOverdue)}
                          {th ? " วัน" : "d"}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--foreground)" }}>
                      {formatTHB(row.amount)}
                      {row.documentAmount !== null &&
                        Math.abs(row.documentAmount - row.amount) > 0.01 && (
                          <div className="font-sans text-[10px]" style={{ color: "#b45309" }}>
                            {th ? "เอกสาร " : "doc "}
                            {formatTHB(row.documentAmount)}
                          </div>
                        )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                      {row.paid_amount > 0 ? formatTHB(row.paid_amount) : "—"}
                    </td>
                    <td
                      className="px-3 py-2.5 text-xs font-mono font-semibold text-right"
                      style={{ color: outstanding > 0 ? "var(--foreground)" : "var(--muted-foreground)" }}
                    >
                      {outstanding > 0 ? formatTHB(outstanding) : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {style[th ? "th" : "en"]}
                      </span>
                      {row.derivedStatus !== row.status && (
                        <div className="text-[10px] mt-0.5" style={{ color: "#b45309" }}>
                          {th ? `บันทึกไว้ว่า ${STATUS_STYLE[row.status][th ? "th" : "en"]}` : `stored as ${STATUS_STYLE[row.status].en}`}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p
          className="px-4 py-3 text-xs border-t"
          style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
        >
          {rows.length > PAGE_SIZE
            ? th
              ? `แสดง ${PAGE_SIZE} จาก ${formatNumber(rows.length)} รายการ · แตะแถวเพื่อบันทึกการชำระ`
              : `Showing ${PAGE_SIZE} of ${formatNumber(rows.length)} · tap a row to record a payment.`
            : th
              ? `${formatNumber(rows.length)} รายการ · แตะแถวเพื่อบันทึกการชำระ`
              : `${formatNumber(rows.length)} document${rows.length === 1 ? "" : "s"} · tap a row to record a payment.`}
        </p>
      </div>

      {open && (
        <PaymentPanel
          key={open.id}
          entry={open}
          lang={lang}
          today={today}
          disabled={disabled}
          disabledReason={disabledReason}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

/**
 * Recording a settlement.
 *
 * The box holds the CUMULATIVE amount settled, not the payment just
 * received, and it starts from what is already recorded. A box that took
 * increments turns a double-submitted form into a double payment with no
 * way to tell afterwards which entry was the mistake — and "mark as fully
 * paid" is one tap away for the case that covers most of the time.
 */
function PaymentPanel({
  entry,
  lang,
  today,
  disabled,
  disabledReason,
  onClose,
}: {
  entry: LedgerEntryView;
  lang: Lang;
  today: string;
  disabled?: boolean;
  disabledReason?: string;
  onClose: () => void;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(recordPaymentAction, idlePayment);
  const [paid, setPaid] = useState(String(entry.paid_amount || ""));

  const typed = Math.max(0, Number(paid.replace(/[,฿\s]/g, "")) || 0);
  const willBe = deriveLedgerStatus(
    { amount: entry.amount, paid_amount: typed, due_date: entry.due_date, status: entry.status },
    today
  );
  const outstanding = Math.round((entry.amount - typed) * 100) / 100;
  const advice = nextAction(entry.kind, entry.derivedStatus, entry.daysOverdue, lang);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <button
        type="button"
        aria-label={th ? "ปิด" : "Close"}
        onClick={onClose}
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div
          className="sticky top-0 flex items-start justify-between gap-3 px-4 sm:px-5 py-3 border-b"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div>
            <div className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
              {entry.doc_no}
              <span className="ml-2 text-xs font-normal" style={{ color: "var(--muted-foreground)" }}>
                {KIND_SHORT[entry.kind][lang]}
              </span>
            </div>
            <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
              {entry.counterparty}
              {entry.sourceLabel && ` · ${entry.sourceLabel}`}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg border text-sm shrink-0"
            style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
          >
            ✕
          </button>
        </div>

        <div className="px-4 sm:px-5 py-4 space-y-3">
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt style={{ color: "var(--muted-foreground)" }}>{th ? "วันที่" : "Issued"}</dt>
              <dd className="font-mono" style={{ color: "var(--foreground)" }}>
                {entry.issue_date}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--muted-foreground)" }}>{th ? "ครบกำหนด" : "Due"}</dt>
              <dd className="font-mono" style={{ color: entry.derivedStatus === "overdue" ? "#b91c1c" : "var(--foreground)" }}>
                {entry.due_date}
                {entry.derivedStatus === "overdue"
                  ? ` (+${entry.daysOverdue}${th ? " วัน" : "d"})`
                  : entry.daysToDue >= 0
                    ? ` (${entry.daysToDue}${th ? " วัน" : "d"})`
                    : ""}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--muted-foreground)" }}>{th ? "จำนวนเงิน" : "Amount"}</dt>
              <dd className="font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                {formatTHB(entry.amount)}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--muted-foreground)" }}>{th ? "อายุหนี้" : "Ageing"}</dt>
              <dd style={{ color: "var(--foreground)" }}>{AGEING_LABEL[entry.bucket][lang]}</dd>
            </div>
          </dl>

          {advice && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fffbeb", color: "#92400e" }}>
              {advice}
            </p>
          )}

          {entry.documentAmount !== null && Math.abs(entry.documentAmount - entry.amount) > 0.01 && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fef9c3", color: "#a16207" }}>
              {th
                ? `เอกสารต้นทางอยู่ที่ ${formatTHB(entry.documentAmount)} ต่างจากยอดในรายการนี้ — แก้ที่เอกสารต้นทาง แล้วยอดจะตรงกัน`
                : `The source document is now ${formatTHB(entry.documentAmount)}, which differs from this entry. Fix it on the document — this screen does not own the amount.`}
            </p>
          )}

          <form action={formAction} className="space-y-3">
            <input type="hidden" name="entry_id" value={entry.id} />

            <div>
              <label htmlFor="paid-amount" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
                {th ? "ชำระแล้วทั้งสิ้น" : "Total settled to date"}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="paid-amount"
                  name="paid_amount"
                  type="text"
                  inputMode="decimal"
                  value={paid}
                  disabled={disabled}
                  onChange={(e) => setPaid(e.target.value)}
                  placeholder="0.00"
                  className="h-10 px-3 rounded-lg border text-sm font-mono w-40"
                  style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setPaid(String(entry.amount))}
                  className="h-10 px-3 rounded-lg border text-xs font-medium disabled:opacity-50"
                  style={{ borderColor: "var(--border)", color: "var(--primary)" }}
                >
                  {th ? "ชำระครบ" : "Settle in full"}
                </button>
              </div>
              <p className="text-[11px] mt-1" style={{ color: "var(--muted-foreground)" }}>
                {th
                  ? "กรอกยอดสะสมทั้งหมด ไม่ใช่เฉพาะงวดนี้ — ส่งซ้ำจึงไม่ทำให้จ่ายซ้ำ"
                  : "This is the running total, not this payment alone — so submitting twice cannot pay twice."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: "var(--muted-foreground)" }}>{th ? "จะกลายเป็น" : "Will save as"}</span>
              <span
                className="px-2 py-1 rounded-full font-semibold"
                style={{ backgroundColor: STATUS_STYLE[willBe].bg, color: STATUS_STYLE[willBe].color }}
              >
                {STATUS_STYLE[willBe][th ? "th" : "en"]}
              </span>
              <span className="font-mono" style={{ color: outstanding > 0 ? "#b45309" : "#15803d" }}>
                {th ? "คงค้าง " : "outstanding "}
                {formatTHB(Math.max(0, outstanding))}
              </span>
            </div>

            {state.error && (
              <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
                {state.error}
              </p>
            )}
            {state.ok && (
              <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
                {th
                  ? `บันทึก ${state.docNo} แล้ว คงค้าง ${formatTHB(state.outstanding)}`
                  : `${state.docNo} saved · ${formatTHB(state.outstanding)} outstanding.`}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <SaveButton lang={lang} disabled={disabled} />
              {disabled && disabledReason && (
                <span className="text-xs" style={{ color: "#b45309" }}>
                  {disabledReason}
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function SaveButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-10 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกการชำระ" : "Record payment"}
    </button>
  );
}
