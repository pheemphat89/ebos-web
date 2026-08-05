"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { savePsiKpiAction } from "../actions/psi.actions";
import { idlePsiKpi } from "../actions/state";
import type { PsiCategoryGroup } from "../services/psi.service";
import type { Lang } from "@/lib/i18n";

/**
 * The KPI a category is judged against.
 *
 * Rendered as a SIBLING of the plan form, never inside it. The grid is one
 * big form and a form cannot contain another; nesting them is invalid HTML
 * and browsers resolve it by silently dropping the inner one, so the
 * dialog would render and its submit button would do nothing.
 */
export function CategoryKpiDialog({
  lang,
  group,
  onClose,
}: {
  lang: Lang;
  group: PsiCategoryGroup;
  onClose: () => void;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(savePsiKpiAction, idlePsiKpi);

  const fields = [
    {
      name: "min_cover_weeks",
      value: group.kpi.minCoverWeeks,
      label: th ? "สั่งด่วน เมื่อคงเหลือต่ำกว่า (สัปดาห์)" : "Order Now below (weeks of cover)",
      step: "0.5",
    },
    {
      name: "target_cover_weeks",
      value: group.kpi.targetCoverWeeks,
      label: th ? "ควรสั่ง เมื่อคงเหลือต่ำกว่า (สัปดาห์)" : "Order Soon below (weeks of cover)",
      step: "0.5",
    },
    {
      name: "over_cover_weeks",
      value: group.kpi.overCoverWeeks,
      label: th ? "สต็อกเกิน เมื่อคงเหลือมากกว่า (สัปดาห์)" : "Over above (weeks of cover)",
      step: "0.5",
    },
    {
      name: "exp_alert_days",
      value: group.kpi.expAlertDays,
      label: th ? "เตือนใกล้หมดอายุ ล่วงหน้า (วัน)" : "Expire Soon within (days)",
      step: "1",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
      role="dialog"
      aria-modal="true"
      aria-label={th ? "ตั้งค่า KPI" : "Category KPI"}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border p-5 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
              {th ? "KPI ของหมวด" : "KPI for"} {group.code} — {th ? group.nameTh : group.nameEn}
            </h3>
            <p className="text-xs mt-1" style={{ color: "var(--muted-foreground)" }}>
              {th
                ? "วัดเป็นสัปดาห์ที่ขายได้ ไม่ใช่จำนวนชิ้น เพราะ 40 ชิ้นคือสี่เดือนของสินค้าหนึ่งและสองวันของอีกสินค้าหนึ่ง"
                : "Measured in weeks of sales, not units — 40 in stock is four months for one product and two days for another."}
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

        {group.kpiIsDefault && (
          <p
            className="mt-3 rounded-lg px-3 py-2 text-xs"
            style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
          >
            {th
              ? "หมวดนี้ยังใช้ค่าเริ่มต้น บันทึกเพื่อกำหนดค่าเฉพาะของหมวดนี้"
              : "This category is still on the defaults. Saving gives it thresholds of its own."}
          </p>
        )}

        <form action={formAction} className="mt-4 space-y-3">
          <input type="hidden" name="category_id" value={group.categoryId} />

          {fields.map((field) => (
            <div key={field.name}>
              <label
                htmlFor={`kpi-${field.name}`}
                className="block text-xs mb-1 font-medium"
                style={{ color: "var(--muted-foreground)" }}
              >
                {field.label}
              </label>
              <input
                id={`kpi-${field.name}`}
                name={field.name}
                type="number"
                min="0"
                step={field.step}
                defaultValue={field.value}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  backgroundColor: "var(--muted)",
                  borderColor: "var(--border)",
                  color: "var(--foreground)",
                }}
              />
            </div>
          ))}

          {state.error && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              {state.error}
            </p>
          )}
          {state.ok && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
              {th ? `บันทึก KPI ของ ${state.categoryCode} แล้ว` : `Saved the KPI for ${state.categoryCode}.`}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <SaveKpiButton lang={lang} />
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ color: "var(--muted-foreground)" }}
            >
              {state.ok ? (th ? "ปิด" : "Close") : th ? "ยกเลิก" : "Cancel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SaveKpiButton({ lang }: { lang: Lang }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending}
      className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึก KPI" : "Save KPI"}
    </button>
  );
}
