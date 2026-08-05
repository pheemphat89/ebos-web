"use client";

import { useState } from "react";
import { formatNumber, formatTHB } from "@/lib/format";
import { PurchaseOrderSheet } from "./PurchaseOrderSheet";
import { PO_STATUS_STYLE, RECEIVE_STATUS_STYLE } from "./status-style";
import type { PurchaseOrderView } from "../services/purchasing.service";
import type { PickerProduct } from "./PurchaseOrderForm";
import type { SupplierRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

const PAGE_SIZE = 50;

/**
 * The order list. Clicking a row opens it for receiving, returns,
 * comments and editing.
 *
 * Two status columns, side by side, because they answer different
 * questions. po_status is the state of the document — has it been sent,
 * is it closed. receive_status is the state of the goods. An ordered PO
 * with nothing received and an ordered PO half received are the same
 * document in different warehouse realities, and one combined column
 * loses exactly the distinction the receiving clerk acts on.
 */
export function PurchaseOrderTable({
  orders,
  suppliers,
  products,
  totalExVat,
  openCount,
  varianceCount,
  lang,
  disabled,
  disabledReason,
  extrasReady,
  extrasReason,
}: {
  orders: PurchaseOrderView[];
  suppliers: SupplierRow[];
  products: PickerProduct[];
  totalExVat: number;
  openCount: number;
  varianceCount: number;
  lang: Lang;
  disabled?: boolean;
  disabledReason?: string;
  extrasReady?: boolean;
  extrasReason?: string;
}) {
  const th = lang === "th";
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = orders.slice(0, PAGE_SIZE);

  // Read from the freshly rendered list rather than held in state, so the
  // sheet shows the new figures after a save revalidates the page instead
  // of a snapshot taken when it was opened.
  const open = openId ? (orders.find((po) => po.id === openId) ?? null) : null;

  return (
    <>
      <div
        className="rounded-xl border overflow-hidden"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
            {th ? "ใบสั่งซื้อ" : "Purchase orders"}
          </h3>
          <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            {formatNumber(orders.length)} {th ? "ใบ" : "orders"} · {formatNumber(openCount)}{" "}
            {th ? "ยังรับไม่ครบ" : "still open"}
            {varianceCount > 0 && (
              <>
                {" · "}
                <strong style={{ color: "#c2410c" }}>
                  {formatNumber(varianceCount)} {th ? "มีปัญหา" : "with a variance"}
                </strong>
              </>
            )}
            {" · "}
            <strong style={{ color: "var(--foreground)" }}>{formatTHB(totalExVat)}</strong>{" "}
            {th ? "ไม่รวม VAT" : "ex-VAT"}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                {[
                  { label: th ? "วันที่สั่ง" : "Ordered", align: "left" },
                  { label: th ? "เลขที่" : "PO no.", align: "left" },
                  { label: th ? "ซัพพลายเออร์" : "Supplier", align: "left" },
                  { label: th ? "กำหนดรับ" : "Expected", align: "left" },
                  { label: th ? "สั่ง / รับ" : "Ordered / received", align: "right" },
                  { label: th ? "คืน" : "Returned", align: "right" },
                  { label: th ? "รวม" : "Total", align: "right" },
                  { label: th ? "เอกสาร" : "Document", align: "left" },
                  { label: th ? "การรับของ" : "Receiving", align: "left" },
                ].map((h) => (
                  <th
                    key={h.label}
                    className={`px-3 py-2.5 text-xs font-semibold ${h.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                    {orders.length === 0
                      ? th
                        ? "ไม่พบใบสั่งซื้อที่ตรงกับตัวกรอง"
                        : "No purchase orders match these filters"
                      : ""}
                  </td>
                </tr>
              )}

              {shown.map((po) => {
                const doc = PO_STATUS_STYLE[po.po_status];
                const rec = RECEIVE_STATUS_STYLE[po.receive_status];
                return (
                  <tr
                    key={po.id}
                    onClick={() => setOpenId(po.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenId(po.id);
                      }
                    }}
                    className="border-t align-top cursor-pointer hover:bg-[var(--muted)] focus:bg-[var(--muted)] outline-none"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {po.order_date}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--foreground)" }}>
                      {po.po_no}
                      {po.fromPsi && (
                        <div
                          className="font-sans mt-0.5 inline-block px-1.5 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
                        >
                          {th ? "จาก PSI" : "from PSI"}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                      <div className="font-medium">{po.supplierName || "—"}</div>
                      <div className="font-mono" style={{ color: "var(--muted-foreground)" }}>
                        {po.supplierCode}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                      {po.expected_date ?? "—"}
                      {po.received_date && (
                        <div className="opacity-70">
                          {th ? "รับ " : "recv "}
                          {po.received_date}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                      {formatNumber(po.quantityOrdered)} / {formatNumber(po.quantityReceived)}
                    </td>
                    <td
                      className="px-3 py-2.5 text-xs font-mono text-right"
                      style={{ color: po.quantityReturned > 0 ? "#c2410c" : "var(--muted-foreground)" }}
                    >
                      {po.quantityReturned > 0 ? formatNumber(po.quantityReturned) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono font-semibold text-right" style={{ color: "var(--foreground)" }}>
                      {formatTHB(po.totalExVat)}
                      {po.landedCostExVat > 0 && (
                        <div className="font-normal" style={{ color: "var(--muted-foreground)" }}>
                          {th ? "รวมขนส่ง " : "incl. landed "}
                          {formatTHB(po.landedCostExVat)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                        style={{ backgroundColor: doc.bg, color: doc.color }}
                      >
                        {doc[th ? "th" : "en"]}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                        style={{ backgroundColor: rec.bg, color: rec.color }}
                      >
                        {rec[th ? "th" : "en"]}
                      </span>
                      {po.derivedReceiveStatus !== po.receive_status && (
                        <div className="text-[10px] mt-0.5" style={{ color: "#b45309" }}>
                          {th ? "ไม่ตรงกับจำนวน" : "differs from quantities"}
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
          className="px-4 sm:px-5 py-3 text-xs border-t"
          style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
        >
          {orders.length > PAGE_SIZE
            ? th
              ? `แสดง ${PAGE_SIZE} จาก ${formatNumber(orders.length)} ใบ ยอดรวมด้านบนคิดจากทั้งหมดที่กรองไว้ ไม่ใช่แค่ที่แสดง · แตะแถวเพื่อรับของ คืนสินค้า หรือแก้ไข`
              : `Showing ${PAGE_SIZE} of ${formatNumber(orders.length)}. The totals above cover every filtered order, not just this page · tap a row to receive, return or edit.`
            : th
              ? "แตะแถวเพื่อรับของ คืนสินค้า เขียนความคิดเห็น หรือแก้ไข"
              : "Tap a row to receive goods, record a return, comment or edit."}
        </p>
      </div>

      {open && (
        <PurchaseOrderSheet
          lang={lang}
          po={open}
          suppliers={suppliers}
          products={products}
          disabled={disabled}
          disabledReason={disabledReason}
          extrasReady={extrasReady}
          extrasReason={extrasReason}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}
