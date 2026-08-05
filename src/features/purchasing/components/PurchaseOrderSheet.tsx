"use client";

import { useState } from "react";
import { formatNumber, formatTHB } from "@/lib/format";
import { CommentTrail } from "./CommentTrail";
import { PurchaseOrderForm, type PickerProduct } from "./PurchaseOrderForm";
import { ReceiveForm } from "./ReceiveForm";
import { ReturnsPanel } from "./ReturnsPanel";
import { PO_STATUS_STYLE, RECEIVE_STATUS_STYLE, VARIANCE_STYLE } from "./status-style";
import type { PurchaseOrderView } from "../services/purchasing.service";
import type { SupplierRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

type Tab = "lines" | "receive" | "returns" | "comments" | "edit";

/**
 * One purchase order, opened.
 *
 * A sheet rather than an expanding table row. The receiving form, the
 * returns list and the comment trail each need their own <form>, and a
 * form cannot contain another — so they cannot all live inside a row of a
 * table that is itself inside a filter form. Lifting them into a sheet
 * also gives them the full width on a phone, where a nested panel inside
 * a horizontally scrolling table is close to unusable.
 *
 * Bottom sheet on a phone, centred panel on a desktop, same as the PO
 * Draft dialog PSI opens.
 */
export function PurchaseOrderSheet({
  lang,
  po,
  suppliers,
  products,
  disabled,
  disabledReason,
  extrasReady = true,
  extrasReason,
  onClose,
}: {
  lang: Lang;
  po: PurchaseOrderView;
  suppliers: SupplierRow[];
  products: PickerProduct[];
  disabled?: boolean;
  disabledReason?: string;
  /** False when schema-05 has not been applied: no returns, no comments. */
  extrasReady?: boolean;
  extrasReason?: string;
  onClose: () => void;
}) {
  const th = lang === "th";
  const [tab, setTab] = useState<Tab>("receive");

  const doc = PO_STATUS_STYLE[po.po_status];
  const rec = RECEIVE_STATUS_STYLE[po.receive_status];
  // The stored status and what the quantities actually say. They diverge
  // when a delivery is recorded elsewhere, or when someone closes a
  // document by hand — worth showing rather than quietly trusting.
  const drifted = po.derivedReceiveStatus !== po.receive_status;

  const tabs: { id: Tab; en: string; th: string; badge?: number }[] = [
    { id: "receive", en: "Receive", th: "รับของ" },
    { id: "lines", en: "Lines", th: "รายการ", badge: po.lines.length },
    { id: "returns", en: "Returns", th: "คืนสินค้า", badge: po.returns.length },
    { id: "comments", en: "Comments", th: "ความคิดเห็น", badge: po.comments.length },
    { id: "edit", en: "Edit", th: "แก้ไข" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      role="dialog"
      aria-modal="true"
      aria-label={`${th ? "ใบสั่งซื้อ" : "Purchase order"} ${po.po_no}`}
    >
      <div
        className="w-full sm:max-w-4xl rounded-t-2xl sm:rounded-2xl border max-h-[92vh] flex flex-col"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="p-4 sm:p-5 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-sm font-mono" style={{ color: "var(--foreground)" }}>
                  {po.po_no}
                </h3>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                  style={{ backgroundColor: doc.bg, color: doc.color }}
                >
                  {doc[th ? "th" : "en"]}
                </span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                  style={{ backgroundColor: rec.bg, color: rec.color }}
                >
                  {rec[th ? "th" : "en"]}
                </span>
                {po.fromPsi && (
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                    style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
                  >
                    {th ? "จาก PSI" : "from PSI"}
                  </span>
                )}
              </div>
              <p className="text-xs mt-1" style={{ color: "var(--muted-foreground)" }}>
                {po.supplierCode} — {po.supplierName} ·{" "}
                {th ? `เครดิต ${po.payment_terms_days} วัน` : `${po.payment_terms_days}-day terms`} ·{" "}
                {th ? "สั่ง" : "ordered"} {po.order_date}
                {po.expected_date ? ` · ${th ? "กำหนดรับ" : "expected"} ${po.expected_date}` : ""}
                {po.received_date ? ` · ${th ? "รับ" : "received"} ${po.received_date}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={th ? "ปิด" : "Close"}
              className="text-lg leading-none px-2 h-8"
              style={{ color: "var(--muted-foreground)" }}
            >
              ×
            </button>
          </div>

          {drifted && (
            <p className="mt-2 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fffbeb", color: "#92400e" }}>
              {th
                ? `จำนวนในรายการบอกว่าควรเป็น "${RECEIVE_STATUS_STYLE[po.derivedReceiveStatus].th}" แต่เอกสารบันทึกไว้เป็น "${rec.th}" — บันทึกการรับของอีกครั้งเพื่อให้ตรงกัน`
                : `The line quantities say this should be "${RECEIVE_STATUS_STYLE[po.derivedReceiveStatus].en}" but the document is stored as "${rec.en}". Save the receipt again to bring them into line.`}
            </p>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs" style={{ color: "var(--muted-foreground)" }}>
            <span>
              {th ? "สินค้า" : "Goods"} <strong style={{ color: "var(--foreground)" }}>{formatTHB(po.goodsExVat)}</strong>
            </span>
            {po.landedCostExVat > 0 && (
              <span>
                {th ? "ขนส่งและอื่นๆ" : "Landed"}{" "}
                <strong style={{ color: "var(--foreground)" }}>{formatTHB(po.landedCostExVat)}</strong>
              </span>
            )}
            <span>
              {th ? "รวม" : "Total"} <strong style={{ color: "var(--foreground)" }}>{formatTHB(po.totalExVat)}</strong>
            </span>
            <span>
              {th ? "สั่ง / รับ" : "Ordered / received"}{" "}
              <strong style={{ color: "var(--foreground)" }}>
                {formatNumber(po.quantityOrdered)} / {formatNumber(po.quantityReceived)}
              </strong>
            </span>
            {po.quantityReturned > 0 && (
              <span>
                {th ? "คืน" : "Returned"}{" "}
                <strong style={{ color: "#c2410c" }}>
                  {formatNumber(po.quantityReturned)} · {formatTHB(po.returnValueExVat)}
                </strong>
              </span>
            )}
          </div>
        </div>

        <div
          className="flex gap-1 px-2 sm:px-5 pt-2 overflow-x-auto border-b"
          style={{ borderColor: "var(--border)" }}
          role="tablist"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="h-9 px-3 rounded-t-lg text-xs font-semibold whitespace-nowrap border-b-2"
              style={
                tab === t.id
                  ? { borderColor: "var(--primary)", color: "var(--primary)" }
                  : { borderColor: "transparent", color: "var(--muted-foreground)" }
              }
            >
              {t[th ? "th" : "en"]}
              {t.badge !== undefined && t.badge > 0 ? ` (${t.badge})` : ""}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto p-4 sm:p-5">
          {tab === "receive" && (
            <ReceiveForm lang={lang} po={po} disabled={disabled} disabledReason={disabledReason} />
          )}

          {tab === "lines" && <LineTable lang={lang} po={po} />}

          {tab === "returns" && (
            <div className="space-y-3">
              {!extrasReady && <ExtrasNotice lang={lang} reason={extrasReason} />}
              <ReturnsPanel
                lang={lang}
                po={po}
                disabled={disabled || !extrasReady}
                disabledReason={extrasReady ? disabledReason : extrasReason}
              />
            </div>
          )}

          {tab === "comments" && (
            <div className="space-y-3">
              {!extrasReady && <ExtrasNotice lang={lang} reason={extrasReason} />}
              <CommentTrail
                lang={lang}
                purchaseOrderId={po.id}
                comments={po.comments}
                disabled={disabled || !extrasReady}
                disabledReason={extrasReady ? disabledReason : extrasReason}
              />
            </div>
          )}

          {tab === "edit" && (
            <PurchaseOrderForm
              lang={lang}
              suppliers={suppliers}
              products={products}
              existing={po}
              disabled={disabled}
              disabledReason={disabledReason}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Shown on the two tabs that need schema-05.
 *
 * Better here than as a failed save: the tab opens, explains itself, and
 * the rest of the order stays usable. Letting the form submit into a
 * missing table would produce a PostgREST error message about a relation
 * not being in the schema cache, which tells a buyer nothing they can act
 * on.
 */
function ExtrasNotice({ lang, reason }: { lang: Lang; reason?: string }) {
  const th = lang === "th";
  return (
    <div className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fffbeb", color: "#92400e" }}>
      <strong className="font-semibold">
        {th ? "ยังใช้ส่วนนี้ไม่ได้" : "Not available yet"}
      </strong>
      <p className="mt-0.5">
        {th
          ? "ตารางสำหรับการคืนสินค้าและความคิดเห็นยังไม่มีในฐานข้อมูล รัน schema-05-purchasing.sql ใน Supabase SQL Editor ส่วนอื่นของใบสั่งซื้อใช้งานได้ตามปกติ"
          : "The tables for returns and comments do not exist yet. Run schema-05-purchasing.sql in the Supabase SQL Editor. The rest of this order works normally."}
      </p>
      {reason && <p className="mt-1 font-mono opacity-80">{reason}</p>}
    </div>
  );
}

/** Read-only line detail: ordered, received, returned, and what stayed. */
function LineTable({ lang, po }: { lang: Lang; po: PurchaseOrderView }) {
  const th = lang === "th";
  return (
    <div className="rounded-xl border overflow-x-auto" style={{ borderColor: "var(--border)" }}>
      <table className="w-full text-xs min-w-[620px]">
        <thead>
          <tr style={{ backgroundColor: "var(--muted)" }}>
            {[
              { label: th ? "สินค้า" : "Product", align: "left" },
              { label: th ? "สั่ง" : "Ordered", align: "right" },
              { label: th ? "รับ" : "Received", align: "right" },
              { label: th ? "คืน" : "Returned", align: "right" },
              { label: th ? "เหลือจริง" : "Net", align: "right" },
              { label: th ? "ต้นทุน/หน่วย" : "Unit cost", align: "right" },
              { label: th ? "รวม" : "Line total", align: "right" },
              { label: th ? "สถานะ" : "Variance", align: "left" },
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
          {po.lines.map((line) => {
            const style = VARIANCE_STYLE[line.variance];
            return (
              <tr key={line.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                <td className="px-2 py-2">
                  <div style={{ color: "var(--foreground)" }}>{line.productName}</div>
                  <div className="font-mono text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                    {line.sku} · {line.unitCode}
                    {line.categoryCode ? ` · ${line.categoryCode}` : ""}
                  </div>
                </td>
                <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--muted-foreground)" }}>
                  {formatNumber(line.quantity_ordered)}
                </td>
                <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--foreground)" }}>
                  {formatNumber(line.quantity_received)}
                </td>
                <td className="px-2 py-2 text-right font-mono" style={{ color: line.returned > 0 ? "#c2410c" : "var(--muted-foreground)" }}>
                  {line.returned > 0 ? formatNumber(line.returned) : "—"}
                </td>
                <td className="px-2 py-2 text-right font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                  {formatNumber(line.netReceived)}
                </td>
                <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--muted-foreground)" }}>
                  {formatTHB(line.unit_cost_exvat)}
                </td>
                <td className="px-2 py-2 text-right font-mono" style={{ color: "var(--foreground)" }}>
                  {formatTHB(line.lineTotalExVat)}
                </td>
                <td className="px-2 py-2">
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold whitespace-nowrap"
                    style={{ backgroundColor: style.bg, color: style.color }}
                  >
                    {style[th ? "th" : "en"]}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-3 py-2 text-[11px] border-t" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
        {th
          ? "“เหลือจริง” คือรับ ลบ คืน — จำนวนที่อยู่ในคลังจริง ส่วน “รับ” ยังคงเป็นจำนวนตามใบส่งของ ซึ่งเป็นตัวเลขที่ซัพพลายเออร์จะวางบิล"
          : "Net is received less returned — what actually stayed. Received keeps saying what the delivery note said, which is the figure the supplier will invoice."}
      </p>
    </div>
  );
}
