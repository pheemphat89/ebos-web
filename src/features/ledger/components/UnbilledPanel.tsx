"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { formatNumber, formatTHB } from "@/lib/format";
import { generateLedgerAction } from "../actions/ledger.actions";
import { idleGenerate } from "../actions/state";
import { KIND_SHORT } from "../types/ledger";
import type { UnbilledDoc } from "../services/ledger.service";
import type { Lang } from "@/lib/i18n";

/**
 * Documents with no receivable or payable against them.
 *
 * This is the part of an AR/AP screen that usually does not exist, and the
 * part that catches the expensive mistake: a book with nothing overdue
 * looks healthy whether it is complete or half-empty, and only a list of
 * what is MISSING can tell those two apart.
 *
 * The button raises the entries the documents imply — one receivable per
 * sales order, one payable per issued PO and per posted expense — with
 * terms taken from the document rather than a global default. It skips
 * anything already billed, so pressing it twice is safe.
 */
export function UnbilledPanel({
  unbilled,
  lang,
  disabled,
  disabledReason,
}: {
  unbilled: UnbilledDoc[];
  lang: Lang;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(generateLedgerAction, idleGenerate);

  const arCount = unbilled.filter((doc) => doc.kind === "ar").length;
  const apCount = unbilled.filter((doc) => doc.kind === "ap").length;
  const value = unbilled.reduce((sum, doc) => sum + doc.amount, 0);

  if (unbilled.length === 0 && !state.ok) {
    return (
      <p
        className="rounded-xl border px-4 py-3 text-xs"
        style={{ backgroundColor: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d" }}
      >
        {th
          ? "ทุกใบขาย ใบสั่งซื้อ และค่าใช้จ่ายที่บันทึกแล้ว มีรายการลูกหนี้/เจ้าหนี้ครบถ้วน"
          : "Every sales order, issued purchase order and posted expense has a receivable or payable against it."}
      </p>
    );
  }

  return (
    <details
      className="rounded-xl border"
      style={{ backgroundColor: "#fffbeb", borderColor: "#fde68a" }}
      open={unbilled.length > 0}
    >
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold" style={{ color: "#92400e" }}>
        {th
          ? `${formatNumber(unbilled.length)} เอกสารยังไม่มีรายการลูกหนี้/เจ้าหนี้`
          : `${formatNumber(unbilled.length)} document${unbilled.length === 1 ? "" : "s"} with no AR/AP entry`}
      </summary>

      <div className="px-4 pb-4 space-y-3">
        <p className="text-xs" style={{ color: "#92400e" }}>
          {th
            ? `ลูกหนี้ ${formatNumber(arCount)} · เจ้าหนี้ ${formatNumber(apCount)} · รวม ${formatTHB(value)} ที่ยังไม่ปรากฏในยอดคงค้างด้านบน`
            : `${formatNumber(arCount)} receivable, ${formatNumber(apCount)} payable, ${formatTHB(value)} in total — none of it counted in the outstanding figures above.`}
        </p>

        <div className="rounded-lg border overflow-x-auto" style={{ borderColor: "#fde68a", backgroundColor: "var(--card)" }}>
          <table className="w-full text-xs min-w-[480px]">
            <thead>
              <tr style={{ backgroundColor: "var(--muted)" }}>
                {[
                  { label: th ? "ประเภท" : "Type", align: "left" },
                  { label: th ? "เอกสาร" : "Document", align: "left" },
                  { label: th ? "วันที่" : "Date", align: "left" },
                  { label: th ? "คู่ค้า" : "Counterparty", align: "left" },
                  { label: th ? "จำนวน" : "Amount", align: "right" },
                ].map((head) => (
                  <th
                    key={head.label}
                    className={`px-3 py-2 font-semibold ${head.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {head.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {unbilled.slice(0, 25).map((doc) => (
                <tr key={`${doc.kind}-${doc.reference}`} className="border-t" style={{ borderColor: "var(--border)" }}>
                  <td className="px-3 py-2 font-semibold" style={{ color: doc.kind === "ar" ? "#059669" : "#d97706" }}>
                    {KIND_SHORT[doc.kind][lang]}
                  </td>
                  <td className="px-3 py-2 font-mono" style={{ color: "var(--foreground)" }}>
                    {doc.reference}
                  </td>
                  <td className="px-3 py-2 font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {doc.date}
                  </td>
                  <td className="px-3 py-2" style={{ color: "var(--foreground)" }}>
                    {doc.counterparty || "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-right" style={{ color: "var(--foreground)" }}>
                    {formatTHB(doc.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {unbilled.length > 25 && (
            <p className="px-3 py-2 text-[11px] border-t" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
              {th
                ? `แสดง 25 จาก ${formatNumber(unbilled.length)} — ปุ่มด้านล่างสร้างให้ครบทุกรายการ`
                : `Showing 25 of ${formatNumber(unbilled.length)}. The button below raises all of them.`}
            </p>
          )}
        </div>

        {state.error && (
          <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
            {state.error}
          </p>
        )}
        {state.ok && (
          <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
            {state.receivables + state.payables === 0
              ? th
                ? "ไม่มีอะไรต้องสร้างเพิ่ม"
                : "Nothing left to raise."
              : th
                ? `สร้างลูกหนี้ ${state.receivables} รายการ เจ้าหนี้ ${state.payables} รายการ`
                : `Raised ${state.receivables} receivable${state.receivables === 1 ? "" : "s"} and ${state.payables} payable${state.payables === 1 ? "" : "s"}.`}
          </p>
        )}

        <form action={formAction} className="flex flex-wrap items-center gap-3">
          <GenerateButton lang={lang} disabled={disabled} />
          <span className="text-xs" style={{ color: disabled ? "#b45309" : "#92400e" }}>
            {disabledReason ??
              (th
                ? "เงื่อนไขการชำระมาจากเอกสารต้นทางและซัพพลายเออร์ · กดซ้ำได้ ระบบข้ามรายการที่มีอยู่แล้ว"
                : "Terms come from the document and the supplier · safe to press twice, anything already billed is skipped.")}
          </span>
        </form>
      </div>
    </details>
  );
}

function GenerateButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending
        ? th
          ? "กำลังสร้าง…"
          : "Raising…"
        : th
          ? "สร้างรายการที่ขาด"
          : "Raise the missing entries"}
    </button>
  );
}
