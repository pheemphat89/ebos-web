"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AddressPicker } from "@/features/geography/components/AddressPicker";
import type { Lang } from "@/lib/i18n";
import type { BranchRow } from "@/database/types/database.types";
import { createCustomerAction } from "../actions/crm.actions";
import { idleCustomerState } from "../actions/state";

/**
 * Registers a customer before their first sale.
 *
 * Every other row in `customers` today exists as a side effect of a sales
 * order carrying a Member ID. This is for the case that path cannot cover
 * — a member sign-up, a wholesale account, a name taken over the phone —
 * where there is a customer to remember before there is an order to
 * attach it to.
 */
export function CustomerForm({
  lang,
  branches,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  branches: BranchRow[];
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(createCustomerAction, idleCustomerState);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        title={disabledReason}
        className="w-full py-3 px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--primary)" }}
      >
        <span>+</span>
        <span>{th ? "เพิ่มลูกค้า" : "Add customer"}</span>
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="rounded-xl border p-5"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
            {th ? "เพิ่มลูกค้า" : "Add customer"}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ช่องที่มี " : "Fields marked "}
            <span className="text-[#dc2626]">*</span>
            {th ? " เป็นช่องบังคับ" : " are required"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-7 h-7 rounded-full text-sm"
          style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={th ? "ชื่อลูกค้า" : "Customer name"} required>
          <input name="name" required className="field-input" />
        </Field>

        <Field
          label={th ? "รหัสสมาชิก" : "Member ID"}
          help={th ? "เว้นว่างได้ถ้ายังไม่มี" : "Leave blank if none yet"}
        >
          <input name="member_id" placeholder="MEM-0042" className="field-input" />
        </Field>

        <Field label={th ? "เบอร์โทร" : "Phone"}>
          <input name="phone" type="tel" placeholder="081-234-5678" className="field-input" />
        </Field>

        <Field label={th ? "อีเมล" : "Email"}>
          <input name="email" type="email" className="field-input" />
        </Field>

        <Field label={th ? "เลขประจำตัวผู้เสียภาษี" : "Tax ID"}>
          <input name="tax_id" placeholder="0105557000789" className="field-input" />
        </Field>

        <Field label={th ? "สาขาประจำ" : "Home branch"}>
          <select name="branch_id" defaultValue="" className="field-input">
            <option value="">{th ? "ไม่ระบุ" : "Unspecified"}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {th ? b.name_th : b.name_en}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        <Field label={th ? "ที่อยู่ 1 — บ้านเลขที่ หมู่บ้าน ชั้น/ห้อง" : "Address 1 — house no., village, unit/floor"}>
          <input name="addr_line1" className="field-input" />
        </Field>
        <Field label={th ? "ที่อยู่ 2 — ซอย หมู่ ถนน" : "Address 2 — soi, moo, street"}>
          <input name="addr_line2" className="field-input" />
        </Field>
      </div>

      <div className="mt-3">
        <AddressPicker lang={lang} prefix="addr" />
      </div>

      <div className="mt-3">
        <Field label={th ? "หมายเหตุ" : "Note"}>
          <textarea name="note" rows={2} className="field-input" style={{ height: "auto" }} />
        </Field>
      </div>

      {state.error && (
        <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
          {state.error}
        </p>
      )}
      {state.ok && state.created && (
        <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
          {th ? `เพิ่มลูกค้า ${state.created} แล้ว` : `Added customer ${state.created}.`}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SubmitButton lang={lang} disabled={disabled} reason={disabledReason} />
        {disabled && disabledReason && (
          <span className="text-xs" style={{ color: "#b45309" }}>
            {disabledReason}
          </span>
        )}
      </div>

      <style>{`
        .field-input {
          width: 100%;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background-color: var(--muted);
          color: var(--foreground);
          font-size: 13px;
          outline: none;
        }
        .field-input:focus { border-color: var(--primary); }
        .field-input:disabled { opacity: 0.55; }
      `}</style>
    </form>
  );
}

function SubmitButton({
  lang,
  disabled,
  reason,
}: {
  lang: Lang;
  disabled?: boolean;
  reason?: string;
}) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      title={reason}
      className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกลูกค้า" : "Save customer"}
    </button>
  );
}

function Field({
  label,
  children,
  required,
  help,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  help?: string;
}) {
  return (
    <div>
      <label className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
        {label}
        {required && <span className="ml-0.5 text-[#dc2626]">*</span>}
      </label>
      {children}
      {help && (
        <p className="mt-1 text-[11px] leading-snug" style={{ color: "var(--muted-foreground)", opacity: 0.8 }}>
          {help}
        </p>
      )}
    </div>
  );
}
