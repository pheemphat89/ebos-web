"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { formatNumber } from "@/lib/format";
import { receivePurchaseOrderAction } from "../actions/purchasing.actions";
import { idleReceive } from "../actions/state";
import { deriveReceiveStatus, nextAction, varianceOf } from "../types/receiving";
import { RECEIVE_STATUS_STYLE, VARIANCE_STYLE } from "./status-style";
import type { PurchaseOrderView } from "../services/purchasing.service";
import type { Lang } from "@/lib/i18n";

/**
 * Recording a delivery.
 *
 * The status is never chosen from a dropdown. A clerk who counts 8 of 10
 * and picks "complete" has made the document disagree with the warehouse,
 * and every report downstream believes the dropdown. It is derived from
 * the quantities, live, and shown before saving so there is no surprise
 * afterwards.
 *
 * The one thing that cannot be derived is whether a short delivery is
 * still expected or has been accepted as final — partial versus short is
 * a decision, not an observation, and it arrives as a checkbox that only
 * appears when there is actually a shortfall to decide about.
 */
export function ReceiveForm({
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
  const [state, formAction] = useActionState(receivePurchaseOrderAction, idleReceive);

  const [quantities, setQuantities] = useState<Record<string, string>>(
    Object.fromEntries(po.lines.map((l) => [l.id, String(l.quantity_received)]))
  );

  /**
   * Starts ticked on an order that was already closed short.
   *
   * Otherwise opening a settled short delivery and pressing Save would
   * silently reopen it as partial — the quantities are unchanged, so
   * nothing on screen would explain why the status moved, and the order
   * would reappear in the open-order list somebody had finished with.
   * The box is a decision, and the last decision is the right default.
   */
  const [closeShort, setCloseShort] = useState(po.receive_status === "short");

  const qtyOf = (id: string) => Math.max(0, Number(quantities[id] ?? 0) || 0);

  const rows = po.lines.map((line) => {
    const received = qtyOf(line.id);
    return { line, received, variance: varianceOf({ ordered: line.quantity_ordered, received }) };
  });

  const status = deriveReceiveStatus(
    rows.map((r) => ({ ordered: r.line.quantity_ordered, received: r.received })),
    closeShort
  );

  const anyShort = rows.some((r) => r.variance === "short");
  const anyOver = rows.some((r) => r.variance === "over");

  const receiveAll = () =>
    setQuantities(Object.fromEntries(po.lines.map((l) => [l.id, String(l.quantity_ordered)])));

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="purchase_order_id" value={po.id} />

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="received-date" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "วันที่รับของ" : "Received date"} <span style={{ color: "#b91c1c" }}>*</span>
          </label>
          <input
            id="received-date"
            name="received_date"
            type="date"
            required
            // Stops the commonest way a future date gets keyed, before the
            // action has to refuse it.
            max={new Date().toISOString().slice(0, 10)}
            defaultValue={po.received_date ?? new Date().toISOString().slice(0, 10)}
            className="h-9 px-2.5 rounded-lg border text-sm"
            style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
          />
        </div>

        <button
          type="button"
          onClick={receiveAll}
          disabled={disabled}
          className="h-9 px-3 rounded-lg border text-xs font-medium disabled:opacity-50"
          style={{ borderColor: "var(--border)", color: "var(--primary)" }}
        >
          {th ? "รับครบตามสั่ง" : "Receive all in full"}
        </button>

        <div className="sm:ml-auto flex items-center gap-2">
          <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            {th ? "จะบันทึกเป็น" : "Will save as"}
          </span>
          <span
            className="text-xs px-2 py-1 rounded-full font-semibold whitespace-nowrap"
            style={{ backgroundColor: RECEIVE_STATUS_STYLE[status].bg, color: RECEIVE_STATUS_STYLE[status].color }}
          >
            {RECEIVE_STATUS_STYLE[status][th ? "th" : "en"]}
          </span>
        </div>
      </div>

      <div className="rounded-xl border overflow-x-auto" style={{ borderColor: "var(--border)" }}>
        <table className="w-full text-xs min-w-[560px]">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {[
                { label: th ? "สินค้า" : "Product", align: "left" },
                { label: th ? "สั่ง" : "Ordered", align: "right" },
                { label: th ? "รับ" : "Received", align: "right" },
                { label: th ? "ต่าง" : "Variance", align: "right" },
                { label: th ? "สิ่งที่ต้องทำ" : "Next action", align: "left" },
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
            {rows.map(({ line, received, variance }) => {
              const delta = received - line.quantity_ordered;
              const style = VARIANCE_STYLE[variance];
              return (
                <tr key={line.id} className="border-t align-top" style={{ borderColor: "var(--border)" }}>
                  <td className="px-2 py-2">
                    <div className="font-medium" style={{ color: "var(--foreground)" }}>
                      {line.productName}
                    </div>
                    <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                      {line.sku} · {line.unitCode}
                    </div>
                    <input type="hidden" name="receive_line_id" value={line.id} />
                  </td>
                  <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {formatNumber(line.quantity_ordered)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      name="receive_qty"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={quantities[line.id] ?? "0"}
                      disabled={disabled}
                      onChange={(e) => setQuantities((prev) => ({ ...prev, [line.id]: e.target.value }))}
                      aria-label={`${line.sku} ${th ? "จำนวนที่รับ" : "quantity received"}`}
                      className="w-24 h-9 text-right px-2 rounded-lg border text-xs"
                      style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
                    />
                  </td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {style[th ? "th" : "en"]}
                    </span>
                    {delta !== 0 && received > 0 && (
                      <div className="font-mono mt-0.5" style={{ color: style.color }}>
                        {delta > 0 ? "+" : ""}
                        {formatNumber(delta)}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2" style={{ color: "var(--muted-foreground)" }}>
                    {nextAction(variance, lang) ?? "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {anyShort && !anyOver && (
        <label
          className="flex items-start gap-2 text-xs cursor-pointer rounded-lg px-3 py-2"
          style={{ backgroundColor: "#fffbeb", color: "#92400e" }}
        >
          <input
            type="checkbox"
            name="close_short"
            checked={closeShort}
            disabled={disabled}
            onChange={(e) => setCloseShort(e.target.checked)}
            className="mt-0.5 accent-amber-600"
          />
          <span>
            <strong className="font-semibold">
              {th ? "ปิดใบสั่งซื้อตามจำนวนที่ได้รับ" : "Close this order at what arrived"}
            </strong>
            <br />
            {th
              ? "ไม่ติ๊ก = ยังรอของส่วนที่เหลือ (รับบางส่วน) · ติ๊ก = ยอมรับจำนวนที่ได้และปิดใบ (รับขาด)"
              : "Unticked means the balance is still expected (partial). Ticked means you accept what came and close it (short)."}
          </span>
        </label>
      )}

      {anyOver && (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#eef2ff", color: "#4338ca" }}>
          {th
            ? "รับเกินที่สั่ง — ถ้าไม่ต้องการส่วนเกิน ให้บันทึกที่แท็บ คืนสินค้า หลังบันทึกการรับของ"
            : "More arrived than was ordered. If you do not want the excess, record it on the Returns tab after saving."}
        </p>
      )}

      {state.error && (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
          {th
            ? `บันทึก ${state.poNo} เป็น ${state.receiveStatus} และปรับสต็อก ${state.linesReceived} รายการแล้ว`
            : `${state.poNo} saved as ${state.receiveStatus}; ${state.linesReceived} line${state.linesReceived === 1 ? "" : "s"} moved into stock.`}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <ReceiveButton lang={lang} disabled={disabled} />
        {disabled && disabledReason && (
          <span className="text-xs" style={{ color: "#b45309" }}>
            {disabledReason}
          </span>
        )}
        <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "บันทึกซ้ำได้ — ระบบจะเขียนรายการสต็อกของใบนี้ใหม่ทั้งหมด ไม่ใช่บวกเพิ่ม"
            : "Safe to save again — the stock entries for this order are rewritten, not added to."}
        </span>
      </div>
    </form>
  );
}

function ReceiveButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกการรับของ" : "Save receipt"}
    </button>
  );
}
