"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { formatTHB, formatNumber } from "@/lib/format";
import { createPoDraftAction } from "../actions/psi.actions";
import { idlePoDraft, type PoDraftLine } from "../actions/state";
import { makeWeek, weekLabel } from "../types/psi-week";
import type { Lang } from "@/lib/i18n";

/**
 * The PO Draft that opens once planned purchases have been saved.
 *
 * Saving the plan and raising a purchase order are deliberately two
 * steps. The plan is committed the moment Save is pressed — nothing here
 * can lose it. Turning it into a document a supplier will be sent is a
 * separate decision, and one this dialog can be closed on without
 * undoing any of the typing behind it.
 *
 * Quantities stay editable because a draft is where the buyer rounds to a
 * case size or trims to a budget. Unit cost does not: it comes from the
 * product master on the server, and a price the browser could set would
 * be a price anyone with the page open could set.
 */
export function PoDraftDialog({
  lang,
  lines,
  onClose,
}: {
  lang: Lang;
  lines: PoDraftLine[];
  onClose: () => void;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(createPoDraftAction, idlePoDraft);
  const [quantities, setQuantities] = useState<Record<string, string>>({});

  const keyOf = (line: PoDraftLine) => `${line.productId}|${line.weekStart}`;
  const qtyOf = (line: PoDraftLine) => quantities[keyOf(line)] ?? String(line.quantity);
  const numberOf = (line: PoDraftLine) => Math.max(0, Number(qtyOf(line)) || 0);

  // One PO per supplier per week, mirrored from the action — the buyer
  // should see the documents they are about to create, not a flat list
  // that turns into an unknown number of POs when they press confirm.
  const groups = new Map<string, { supplier: string; weekStart: string; lines: PoDraftLine[] }>();
  for (const line of lines) {
    const key = `${line.supplierId ?? "none"}|${line.weekStart}`;
    const group = groups.get(key) ?? {
      supplier: line.supplierCode ? `${line.supplierCode} — ${line.supplierName}` : "",
      weekStart: line.weekStart,
      lines: [],
    };
    group.lines.push(line);
    groups.set(key, group);
  }

  const kept = lines.filter((line) => numberOf(line) > 0);
  const totalValue = kept.reduce((sum, line) => sum + numberOf(line) * line.unitCostExVat, 0);
  const poCount = new Set(kept.map((line) => `${line.supplierId ?? "none"}|${line.weekStart}`)).size;
  const missingSupplier = kept.filter((line) => !line.supplierId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      role="dialog"
      aria-modal="true"
      aria-label={th ? "ร่างใบสั่งซื้อ" : "PO Draft"}
    >
      <div
        className="w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl border max-h-[92vh] flex flex-col"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="flex items-start gap-3 p-5 pb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
              {th ? "ร่างใบสั่งซื้อ (PO Draft)" : "PO Draft"}
            </h3>
            <p className="text-xs mt-1" style={{ color: "var(--muted-foreground)" }}>
              {th
                ? "บันทึกแผนเรียบร้อยแล้ว ยืนยันเพื่อสร้างใบสั่งซื้อสถานะร่างในโมดูลจัดซื้อ"
                : "The plan is already saved. Confirming creates draft purchase orders in the Purchase module."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={th ? "ปิด" : "Close"}
            className="text-lg leading-none px-2"
            style={{ color: "var(--muted-foreground)" }}
          >
            ×
          </button>
        </div>

        {state.ok ? (
          <div className="px-5 pb-5">
            <p
              className="rounded-lg px-3 py-2 text-xs"
              style={{ backgroundColor: "#dcfce7", color: "#15803d" }}
            >
              {th
                ? `สร้างใบสั่งซื้อ ${state.created.length} ใบ (${state.lines} รายการ): ${state.created.join(", ")}`
                : `Created ${state.created.length} purchase order${state.created.length === 1 ? "" : "s"} with ${state.lines} line${state.lines === 1 ? "" : "s"}: ${state.created.join(", ")}.`}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <a
                href="/execution/purchase-order"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {th ? "เปิดโมดูลจัดซื้อ" : "Open Purchase / PO"}
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ color: "var(--muted-foreground)" }}
              >
                {th ? "กลับไปที่ PSI" : "Back to PSI"}
              </button>
            </div>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col min-h-0">
            <div className="overflow-y-auto px-5 space-y-4">
              {[...groups.values()].map((group) => {
                const week = makeWeek(group.weekStart, group.weekStart);
                const groupKept = group.lines.filter((line) => numberOf(line) > 0);
                return (
                  <section
                    key={`${group.supplier}|${group.weekStart}`}
                    className="rounded-xl border"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <div
                      className="px-3 py-2 text-xs font-semibold flex flex-wrap gap-x-3 gap-y-1"
                      style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}
                    >
                      <span>{group.supplier || (th ? "⚠ ไม่มีซัพพลายเออร์" : "⚠ No supplier")}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>
                        {th ? "ต้องการสัปดาห์" : "wanted week of"} {weekLabel(week, lang)}
                      </span>
                      {groupKept.length === 0 && (
                        <span style={{ color: "var(--muted-foreground)" }}>
                          {th ? "· ไม่สร้างใบนี้" : "· will not be created"}
                        </span>
                      )}
                    </div>
                    <table className="w-full text-xs">
                      <tbody>
                        {group.lines.map((line) => (
                          <tr key={keyOf(line)} className="border-t" style={{ borderColor: "var(--border)" }}>
                            <td className="px-3 py-2">
                              <div className="font-medium" style={{ color: "var(--foreground)" }}>
                                {line.productName}
                              </div>
                              <div className="font-mono" style={{ color: "var(--muted-foreground)" }}>
                                {line.sku}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap" style={{ color: "var(--muted-foreground)" }}>
                              {formatTHB(line.unitCostExVat)} / {line.unitCode || (th ? "หน่วย" : "unit")}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={qtyOf(line)}
                                onChange={(e) =>
                                  setQuantities((prev) => ({ ...prev, [keyOf(line)]: e.target.value }))
                                }
                                aria-label={`${line.sku} ${th ? "จำนวน" : "quantity"}`}
                                className="w-20 text-right px-2 py-1 rounded border text-xs"
                                style={{
                                  backgroundColor: "var(--muted)",
                                  borderColor: "var(--border)",
                                  color: "var(--foreground)",
                                }}
                              />
                            </td>
                            <td
                              className="px-3 py-2 text-right font-mono whitespace-nowrap"
                              style={{ color: "var(--foreground)" }}
                            >
                              {formatTHB(numberOf(line) * line.unitCostExVat)}
                              {/* A zero quantity submits nothing, which is how a
                                  line is dropped from the draft without a
                                  separate remove control. */}
                              {numberOf(line) > 0 && (
                                <>
                                  <input type="hidden" name="draft_product" value={line.productId} />
                                  <input type="hidden" name="draft_week" value={line.weekStart} />
                                  <input type="hidden" name="draft_qty" value={numberOf(line)} />
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                );
              })}
            </div>

            <div className="p-5 pt-3 border-t space-y-3" style={{ borderColor: "var(--border)" }}>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--muted-foreground)" }}>
                <span>
                  {th ? "จะสร้าง" : "Will create"}{" "}
                  <strong style={{ color: "var(--foreground)" }}>{poCount}</strong>{" "}
                  {th ? "ใบสั่งซื้อ" : `purchase order${poCount === 1 ? "" : "s"}`}
                </span>
                <span>
                  {th ? "รวม" : "Total"}{" "}
                  <strong style={{ color: "var(--foreground)" }}>{formatNumber(kept.length)}</strong>{" "}
                  {th ? "รายการ" : `line${kept.length === 1 ? "" : "s"}`}
                </span>
                <span>
                  {th ? "มูลค่า (ไม่รวม VAT)" : "Value (ex-VAT)"}{" "}
                  <strong style={{ color: "var(--foreground)" }}>{formatTHB(totalValue)}</strong>
                </span>
              </div>

              {missingSupplier.length > 0 && (
                <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fef9c3", color: "#a16207" }}>
                  {th
                    ? `ต้องกำหนดซัพพลายเออร์ให้ ${missingSupplier.map((l) => l.sku).join(", ")} ก่อนจึงจะออกใบสั่งซื้อได้`
                    : `Set a supplier on ${missingSupplier.map((l) => l.sku).join(", ")} before a purchase order can be raised.`}
                </p>
              )}

              {state.error && (
                <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
                  {state.error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <ConfirmButton lang={lang} count={poCount} disabled={kept.length === 0 || missingSupplier.length > 0} />
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {th ? "ยังไม่สร้างตอนนี้" : "Not now"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function ConfirmButton({ lang, count, disabled }: { lang: Lang; count: number; disabled: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending
        ? th
          ? "กำลังสร้าง…"
          : "Creating…"
        : th
          ? `สร้างใบสั่งซื้อ ${count} ใบ`
          : `Create ${count} purchase order${count === 1 ? "" : "s"}`}
    </button>
  );
}
