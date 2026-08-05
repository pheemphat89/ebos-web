"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { formatTHB } from "@/lib/format";
import {
  createPurchaseOrderAction,
  updatePurchaseOrderAction,
} from "../actions/purchasing.actions";
import { idlePurchase } from "../actions/state";
import { PO_STATUS_STYLE } from "./status-style";
import type { PurchaseOrderView } from "../services/purchasing.service";
import type { PoStatus, SupplierRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

export interface PickerProduct {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  costExVat: number;
  supplierId: string | null;
}

interface DraftLine {
  key: number;
  productId: string;
  quantity: string;
  cost: string;
}

let nextKey = 1;
const blankLine = (): DraftLine => ({ key: nextKey++, productId: "", quantity: "1", cost: "" });

/**
 * Raising and editing a purchase order.
 *
 * One component for both, because the two forms differ in three fields
 * and keeping them apart would mean every future change to a line editor
 * has to be made twice — and made identically, which is the part that
 * stops happening after a few months.
 *
 * WHAT EDITING CANNOT CHANGE: the supplier and the order date. Both are
 * snapshotted onto the document at issue — the payment terms come from
 * the supplier as they were on the day, and an aged-payables run counts
 * from the order date. Changing either after the fact silently rewrites
 * when money is due. Cancel the order and raise a new one instead.
 */
export function PurchaseOrderForm({
  lang,
  suppliers,
  products,
  existing,
  disabled,
  disabledReason,
  onSaved,
}: {
  lang: Lang;
  suppliers: SupplierRow[];
  products: PickerProduct[];
  existing?: PurchaseOrderView;
  disabled?: boolean;
  disabledReason?: string;
  onSaved?: () => void;
}) {
  const th = lang === "th";
  const editing = Boolean(existing);
  const [state, formAction] = useActionState(
    editing ? updatePurchaseOrderAction : createPurchaseOrderAction,
    idlePurchase
  );

  const [supplierId, setSupplierId] = useState(existing?.supplier_id ?? "");
  const [lines, setLines] = useState<DraftLine[]>(
    existing
      ? existing.lines.map((l) => ({
          key: nextKey++,
          productId: l.product_id,
          quantity: String(l.quantity_ordered),
          cost: String(l.unit_cost_exvat),
        }))
      : [blankLine()]
  );
  const [formExpanded, setFormExpanded] = useState(!!existing);

  // Cleared on a successful save so the next order starts empty rather
  // than pre-filled with the last one, which is how duplicates happen.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok && !editing) {
      setLines([blankLine()]);
      setSupplierId("");
      setFormExpanded(false);
    }
    if (state.ok) onSaved?.();
  }

  const linesLocked = editing && !existing!.linesEditable;

  const setLine = (key: number, patch: Partial<DraftLine>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const productById = new Map(products.map((p) => [p.id, p]));

  const goodsTotal = lines.reduce((sum, l) => {
    const qty = Number(l.quantity) || 0;
    const cost = Number(l.cost) || 0;
    return sum + Math.round(qty * cost * 100) / 100;
  }, 0);

  /**
   * Products from the chosen supplier first. A buyer raising an order on
   * one supplier almost never wants another supplier's catalogue, but
   * occasionally does — so the rest stay available below rather than
   * being filtered out and needing an explanation.
   */
  const ordered = supplierId
    ? [
        ...products.filter((p) => p.supplierId === supplierId),
        ...products.filter((p) => p.supplierId !== supplierId),
      ]
    : products;
  const ownCount = supplierId ? products.filter((p) => p.supplierId === supplierId).length : 0;

  return (
    <div className="space-y-4">
      {!formExpanded && !editing && (
        <button
          type="button"
          onClick={() => setFormExpanded(true)}
          className="w-full py-3 px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--primary)" }}
        >
          <span>+</span>
          <span>{th ? "ใบสั่งซื้อใหม่" : "New purchase order"}</span>
        </button>
      )}

      {(formExpanded || editing) && (
        <form action={formAction} className="space-y-4 rounded-xl border p-5" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
                {editing ? (th ? "แก้ไขใบสั่งซื้อ" : "Edit purchase order") : (th ? "สร้างใบสั่งซื้อ" : "Create purchase order")}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                {th ? "ช่องที่มี " : "Fields marked "}
                <span className="text-[#dc2626]">*</span>
                {th ? " เป็นช่องบังคับ" : " are required"}
              </p>
            </div>
            {!editing && (
              <button
                type="button"
                onClick={() => setFormExpanded(false)}
                className="mt-0 text-lg leading-none"
                style={{ color: "var(--muted-foreground)" }}
              >
                ✕
              </button>
            )}
          </div>

          {editing && <input type="hidden" name="purchase_order_id" value={existing!.id} />}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="col-span-2">
              <label htmlFor="po-supplier" className="po-label">
                {th ? "ซัพพลายเออร์" : "Supplier"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <select
                id="po-supplier"
                name="supplier_id"
                required
                value={supplierId}
                disabled={editing}
                onChange={(e) => setSupplierId(e.target.value)}
                className="po-input"
                title={editing ? (th ? "เปลี่ยนซัพพลายเออร์ไม่ได้หลังออกเอกสารแล้ว" : "Fixed once the document is raised") : undefined}
              >
                <option value="">{th ? "เลือกซัพพลายเออร์" : "Choose a supplier"}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name} · {th ? `เครดิต ${s.payment_terms_days} วัน` : `${s.payment_terms_days}-day terms`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="po-order-date" className="po-label">
                {th ? "วันที่สั่ง" : "Order date"} <span style={{ color: "#b91c1c" }}>*</span>
              </label>
              <input
                id="po-order-date"
                name="order_date"
                type="date"
                required={!editing}
                defaultValue={existing?.order_date ?? new Date().toISOString().slice(0, 10)}
                disabled={editing}
                className="po-input"
              />
            </div>

            <div>
              <label htmlFor="po-expected" className="po-label">
                {th ? "กำหนดรับ" : "Expected"}
              </label>
              <input
                id="po-expected"
                name="expected_date"
                type="date"
                defaultValue={existing?.expected_date ?? ""}
                className="po-input"
              />
            </div>

            <div>
              <label htmlFor="po-status" className="po-label">
                {th ? "สถานะเอกสาร" : "Document status"}
              </label>
              <select id="po-status" name="po_status" defaultValue={existing?.po_status ?? "draft"} className="po-input">
                {(Object.keys(PO_STATUS_STYLE) as PoStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {PO_STATUS_STYLE[s][th ? "th" : "en"]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="po-freight" className="po-label">
                {th ? "ค่าขนส่ง" : "Freight"}
              </label>
              <input
                id="po-freight"
                name="freight_cost_exvat"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                defaultValue={existing?.freight_cost_exvat ?? 0}
                className="po-input"
              />
            </div>

            <div>
              <label htmlFor="po-duty" className="po-label">
                {th ? "ภาษีนำเข้า" : "Duty"}
              </label>
              <input
                id="po-duty"
                name="duty_cost_exvat"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                defaultValue={existing?.duty_cost_exvat ?? 0}
                className="po-input"
              />
            </div>

            <div>
              <label htmlFor="po-other" className="po-label">
                {th ? "ค่าใช้จ่ายอื่น" : "Other cost"}
              </label>
              <input
                id="po-other"
                name="other_cost_exvat"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                defaultValue={existing?.other_cost_exvat ?? 0}
                className="po-input"
              />
            </div>
          </div>

          <p className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
            {th
              ? "ค่าขนส่ง ภาษีนำเข้า และค่าใช้จ่ายอื่นเก็บไว้ที่หัวเอกสาร เพราะเรียกเก็บต่อการขนส่งหนึ่งครั้ง แล้วเฉลี่ยลงรายการตามมูลค่าเมื่ออ่านรายงาน"
              : "Freight, duty and other costs sit on the header because they are charged per shipment, then apportioned to lines by value at read time."}
          </p>

          <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border)" }}>
            <div
              className="px-3 py-2 flex flex-wrap items-center gap-2 border-b"
              style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)" }}
            >
              <span className="text-xs font-semibold" style={{ color: "var(--foreground)" }}>
                {th ? "รายการสินค้า" : "Line items"}
              </span>
              {linesLocked && (
                <span className="text-[11px]" style={{ color: "#b45309" }}>
                  {th
                    ? "รับของแล้ว จึงแก้รายการไม่ได้ — ถ้าต้องตัดออกให้บันทึกการคืนสินค้าแทน"
                    : "Goods have been received, so the lines are fixed. Record a return if something has to come off."}
                </span>
              )}
              <span className="ml-auto text-xs font-mono" style={{ color: "var(--foreground)" }}>
                {formatTHB(goodsTotal)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[520px]">
                <thead>
                  <tr style={{ backgroundColor: "var(--card)" }}>
                    {[
                      th ? "สินค้า" : "Product",
                      th ? "จำนวน" : "Qty",
                      th ? "ต้นทุน/หน่วย" : "Unit cost",
                      th ? "รวม" : "Total",
                      "",
                    ].map((h, i) => (
                      <th
                        key={i}
                        className={`px-2 py-1.5 font-semibold ${i === 0 ? "text-left" : "text-right"}`}
                        style={{ color: "var(--muted-foreground)" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => {
                    const product = productById.get(line.productId);
                    const total = (Number(line.quantity) || 0) * (Number(line.cost) || 0);
                    return (
                      <tr key={line.key} className="border-t" style={{ borderColor: "var(--border)" }}>
                        <td className="px-2 py-1.5">
                          <select
                            name="line_product"
                            value={line.productId}
                            disabled={linesLocked}
                            onChange={(e) => {
                              const picked = productById.get(e.target.value);
                              setLine(line.key, {
                                productId: e.target.value,
                                cost: line.cost || String(picked?.costExVat ?? ""),
                              });
                            }}
                            className="po-input"
                          >
                            <option value="">{th ? "เลือกสินค้า" : "Choose a product"}</option>
                            {ordered.map((p, index) => (
                              <option key={p.id} value={p.id}>
                                {ownCount > 0 && index === ownCount ? "— " : ""}
                                {p.sku} — {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <input
                            name="line_qty"
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={line.quantity}
                            disabled={linesLocked}
                            onChange={(e) => setLine(line.key, { quantity: e.target.value })}
                            className="po-input text-right w-20"
                            aria-label={th ? "จำนวน" : "Quantity"}
                          />
                          {product && (
                            <div className="text-[10px] mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                              {product.unitCode}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <input
                            name="line_cost"
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            value={line.cost}
                            disabled={linesLocked}
                            onChange={(e) => setLine(line.key, { cost: e.target.value })}
                            className="po-input text-right w-24"
                            aria-label={th ? "ต้นทุนต่อหน่วย" : "Unit cost"}
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono" style={{ color: "var(--foreground)" }}>
                          {formatTHB(total)}
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          {!linesLocked && lines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                              aria-label={th ? "ลบบรรทัด" : "Remove line"}
                              className="px-2 h-8 rounded"
                              style={{ color: "#b91c1c" }}
                            >
                              ×
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!linesLocked && (
              <div className="px-3 py-2 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, blankLine()])}
                  className="text-xs font-medium"
                  style={{ color: "var(--primary)" }}
                >
                  {th ? "+ เพิ่มบรรทัด" : "+ Add line"}
                </button>
              </div>
            )}
            </div>

          <div>
            <label htmlFor="po-note" className="po-label">
              {th ? "หมายเหตุ" : "Note"}
            </label>
            <textarea
              id="po-note"
              name="note"
              rows={2}
              defaultValue={existing?.note ?? ""}
              className="po-input"
              style={{ height: "auto", padding: "8px 10px" }}
            />
          </div>

          {state.error && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              {state.error}
            </p>
          )}
          {state.ok && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
              {editing
                ? th
                  ? `บันทึก ${state.created} แล้ว`
                  : `Saved ${state.created}.`
                : th
                  ? `สร้างใบสั่งซื้อ ${state.created} แล้ว`
                  : `Created ${state.created}.`}
            </p>
          )}

          <SubmitButton lang={lang} editing={editing} disabled={disabled} reason={disabledReason} />

          <style>{`
            .po-label {
              display: block;
              font-size: 12px;
              font-weight: 500;
              margin-bottom: 4px;
              color: var(--muted-foreground);
            }
            .po-input {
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
            .po-input:disabled { opacity: 0.6; cursor: not-allowed; }
          `}</style>
        </form>
      )}
    </div>
  );
}

function SubmitButton({
  lang,
  editing,
  disabled,
  reason,
}: {
  lang: Lang;
  editing: boolean;
  disabled?: boolean;
  reason?: string;
}) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="submit"
        disabled={pending || disabled}
        title={reason}
        className="h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: "var(--primary)" }}
      >
        {pending
          ? th
            ? "กำลังบันทึก…"
            : "Saving…"
          : editing
            ? th
              ? "บันทึกการแก้ไข"
              : "Save changes"
            : th
              ? "สร้างใบสั่งซื้อ"
              : "Create purchase order"}
      </button>
      {disabled && reason && (
        <span className="text-xs" style={{ color: "#b45309" }}>
          {reason}
        </span>
      )}
    </div>
  );
}
