"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { formatNumber, formatTHB } from "@/lib/format";
import {
  createPurchaseReturnAction,
  updateReturnStatusAction,
} from "../actions/purchasing.actions";
import { idlePurchase } from "../actions/state";
import { RETURN_REASONS, RETURN_STATUSES } from "../types/receiving";
import { RETURN_STATUS_STYLE } from "./status-style";
import type { PurchaseOrderView } from "../services/purchasing.service";
import type { Lang } from "@/lib/i18n";

/**
 * Sending goods back.
 *
 * A return never edits the receipt. What arrived, arrived — that is what
 * the delivery note said and what the supplier will invoice; this is a
 * second event that nets the stock out again and leaves the discrepancy
 * on the record. Editing the receipt instead would erase the very thing
 * a claim has to prove.
 *
 * Only lines with goods still here can be returned, and only up to what
 * is left after earlier returns. Sending back more than turned up would
 * drive the stock ledger negative on a product that was never short.
 */
export function ReturnsPanel({
  lang,
  po,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  po: PurchaseOrderView;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(createPurchaseReturnAction, idlePurchase);
  const [lineId, setLineId] = useState("");

  const returnable = po.lines
    .map((line) => ({ line, left: line.quantity_received - line.returned }))
    .filter((row) => row.left > 0);

  const chosen = returnable.find((row) => row.line.id === lineId);

  return (
    <div className="space-y-4">
      {po.returns.length > 0 && (
        <div className="rounded-xl border overflow-x-auto" style={{ borderColor: "var(--border)" }}>
          <table className="w-full text-xs min-w-[620px]">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                {[
                  { label: th ? "เลขที่" : "Return no.", align: "left" },
                  { label: th ? "วันที่" : "Date", align: "left" },
                  { label: th ? "สินค้า" : "Product", align: "left" },
                  { label: th ? "จำนวน" : "Qty", align: "right" },
                  { label: th ? "มูลค่า" : "Value", align: "right" },
                  { label: th ? "เหตุผล" : "Reason", align: "left" },
                  { label: th ? "สถานะ" : "Status", align: "left" },
                ].map((h) => (
                  <th
                    key={h.label}
                    className={`px-2 py-2 font-semibold ${h.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {po.returns.map((row) => {
                const style = RETURN_STATUS_STYLE[row.status];
                const reason = RETURN_REASONS.find((r) => r.value === row.reason);
                return (
                  <tr key={row.id} className="border-t align-top" style={{ borderColor: "var(--border)" }}>
                    <td className="px-2 py-2 font-mono" style={{ color: "var(--foreground)" }}>
                      {row.return_no}
                    </td>
                    <td className="px-2 py-2 font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {row.return_date}
                    </td>
                    <td className="px-2 py-2">
                      <div style={{ color: "var(--foreground)" }}>{row.productName}</div>
                      <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                        {row.sku}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--foreground)" }}>
                      {formatNumber(row.quantity)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--foreground)" }}>
                      {formatTHB(row.valueExVat)}
                    </td>
                    <td className="px-2 py-2" style={{ color: "var(--muted-foreground)" }}>
                      {reason ? reason[th ? "th" : "en"] : row.reason}
                      {row.note && <div className="opacity-80">{row.note}</div>}
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold whitespace-nowrap"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {style[th ? "th" : "en"]}
                      </span>
                      <StatusChanger lang={lang} returnId={row.id} current={row.status} disabled={disabled} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="px-3 py-2 text-[11px] border-t" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
            {th
              ? "ถูกปฏิเสธ = ซัพพลายเออร์ไม่รับคืน ของยังอยู่กับเรา ระบบจะคืนจำนวนกลับเข้าสต็อกให้"
              : "Rejected means the supplier refused the claim and the goods stayed here, so the quantity goes back into stock."}
          </p>
        </div>
      )}

      {returnable.length === 0 ? (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
          {po.quantityReceived === 0
            ? th
              ? "ยังไม่ได้รับของ จึงยังไม่มีอะไรให้คืน"
              : "Nothing has been received yet, so there is nothing to send back."
            : th
              ? "คืนครบทุกรายการที่รับมาแล้ว"
              : "Everything received has already been returned."}
        </p>
      ) : (
        <form action={formAction} className="rounded-xl border p-3 space-y-3" style={{ borderColor: "var(--border)" }}>
          <h4 className="text-xs font-semibold" style={{ color: "var(--foreground)" }}>
            {th ? "บันทึกการคืนสินค้า" : "Record a return"}
          </h4>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="col-span-2">
              <label htmlFor="ret-line" className="ret-label">
                {th ? "รายการที่รับมา" : "Received line"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <select
                id="ret-line"
                name="purchase_order_line_id"
                required
                value={lineId}
                disabled={disabled}
                onChange={(e) => setLineId(e.target.value)}
                className="ret-input"
              >
                <option value="">{th ? "เลือกรายการ" : "Choose a line"}</option>
                {returnable.map(({ line, left }) => (
                  <option key={line.id} value={line.id}>
                    {line.sku} — {line.productName} ({th ? "คืนได้" : "up to"} {formatNumber(left)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ret-qty" className="ret-label">
                {th ? "จำนวน" : "Quantity"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <input
                id="ret-qty"
                name="quantity"
                type="number"
                min="0"
                max={chosen?.left}
                step="1"
                inputMode="numeric"
                required
                disabled={disabled}
                className="ret-input"
              />
              {chosen && (
                <p className="text-[10px] mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "คืนได้สูงสุด" : "At most"} {formatNumber(chosen.left)} {chosen.line.unitCode}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="ret-date" className="ret-label">
                {th ? "วันที่คืน" : "Return date"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <input
                id="ret-date"
                name="return_date"
                type="date"
                required
                disabled={disabled}
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="ret-input"
              />
            </div>

            <div className="col-span-2">
              <label htmlFor="ret-reason" className="ret-label">
                {th ? "เหตุผล" : "Reason"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <select id="ret-reason" name="reason" required disabled={disabled} className="ret-input">
                <option value="">{th ? "เลือกเหตุผล" : "Choose a reason"}</option>
                {RETURN_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r[th ? "th" : "en"]}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label htmlFor="ret-note" className="ret-label">
                {th ? "รายละเอียด" : "Detail"}
              </label>
              <input
                id="ret-note"
                name="note"
                type="text"
                disabled={disabled}
                placeholder={th ? "เช่น กล่องยับ 2 ใบ" : "e.g. two cartons crushed"}
                className="ret-input"
              />
            </div>
          </div>

          {state.error && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              {state.error}
            </p>
          )}
          {state.ok && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
              {th ? `บันทึกการคืน ${state.created} และตัดสต็อกแล้ว` : `Recorded ${state.created} and took it out of stock.`}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <ReturnButton lang={lang} disabled={disabled} />
            {disabled && disabledReason && (
              <span className="text-xs" style={{ color: "#b45309" }}>
                {disabledReason}
              </span>
            )}
          </div>

          <style>{`
            .ret-label {
              display: block;
              font-size: 12px;
              font-weight: 500;
              margin-bottom: 4px;
              color: var(--muted-foreground);
            }
            .ret-input {
              width: 100%;
              height: 36px;
              padding: 0 10px;
              border-radius: 8px;
              border: 1px solid var(--border);
              background-color: var(--muted);
              color: var(--foreground);
              font-size: 13px;
              outline: none;
            }
            .ret-input:disabled { opacity: 0.6; cursor: not-allowed; }
          `}</style>
        </form>
      )}
    </div>
  );
}

/** Moves a return along its lifecycle without leaving the row. */
function StatusChanger({
  lang,
  returnId,
  current,
  disabled,
}: {
  lang: Lang;
  returnId: string;
  current: string;
  disabled?: boolean;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(updateReturnStatusAction, idlePurchase);

  return (
    <form action={formAction} className="mt-1 flex items-center gap-1">
      <input type="hidden" name="return_id" value={returnId} />
      <select
        name="status"
        defaultValue={current}
        disabled={disabled}
        aria-label={th ? "เปลี่ยนสถานะการคืน" : "Change return status"}
        className="h-7 px-1 rounded border text-[10px]"
        style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
      >
        {RETURN_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s[th ? "th" : "en"]}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={disabled}
        className="h-7 px-2 rounded text-[10px] font-semibold disabled:opacity-50"
        style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
      >
        {th ? "อัปเดต" : "Update"}
      </button>
      {state.error && (
        <span className="text-[10px]" style={{ color: "#b91c1c" }}>
          {state.error}
        </span>
      )}
    </form>
  );
}

function ReturnButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกการคืน" : "Record return"}
    </button>
  );
}
