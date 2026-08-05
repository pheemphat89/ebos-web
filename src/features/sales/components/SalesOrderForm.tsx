"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AddressPicker } from "@/features/geography/components/AddressPicker";
import { formatTHB } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { BranchRow } from "@/database/types/database.types";
import { LineItemRow, type DraftLine } from "./LineItemRow";
import { createSalesOrderAction } from "../actions/sales.actions";
import { idleSalesState } from "../actions/state";
import type { PickerCustomer, PickerProduct } from "../services/sales.service";
import { PAYMENT_METHODS, SALES_CHANNELS, SALES_STATUSES } from "../types/sales-attrs";

const STATUS_LABEL: Record<string, { en: string; th: string }> = {
  pending: { en: "Pending", th: "รอดำเนินการ" },
  processing: { en: "Processing", th: "กำลังดำเนินการ" },
  shipped: { en: "Shipped", th: "จัดส่งแล้ว" },
  delivered: { en: "Delivered", th: "ส่งถึงแล้ว" },
  cancelled: { en: "Cancelled", th: "ยกเลิก" },
  returned: { en: "Returned", th: "ตีกลับ" },
};

/**
 * Sales record entry.
 *
 * Laid out in the order a person actually has the information: what the
 * order is, who bought it, where it goes, what was in it, then the money
 * adjustments that apply to the whole order rather than to any one line.
 */
export function SalesOrderForm({
  lang,
  products,
  customers,
  branches,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  products: PickerProduct[];
  customers: PickerCustomer[];
  branches: BranchRow[];
  disabled?: boolean;
  /** Shown beside the button when it is off, so it explains itself. */
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(createSalesOrderAction, idleSalesState);
  const [open, setOpen] = useState(false);

  const [lines, setLines] = useState<DraftLine[]>([{ key: 1, sku: "", qty: 1, price: 0 }]);
  const [member, setMember] = useState<PickerCustomer | null>(null);
  // Held separately from `member` because a new member ID is one that
  // matches nothing yet. Deriving the input's value from `member` would
  // make it undefined whenever no match was found, flipping the field
  // between controlled and uncontrolled as the user types.
  const [memberId, setMemberId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [taxId, setTaxId] = useState("");

  const [shipping, setShipping] = useState(0);
  const [coupon, setCoupon] = useState(0);
  const [platform, setPlatform] = useState(0);
  const [memberDisc, setMemberDisc] = useState(0);
  const [pointDisc, setPointDisc] = useState(0);

  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const grandTotal = Math.max(0, subtotal + shipping - coupon - platform - memberDisc - pointDisc);

  /**
   * Choosing a member fills the customer section from the database.
   *
   * The address picker is remounted via `key` rather than being made
   * controlled: it owns three dependent dropdowns whose option lists are
   * fetched, and re-driving all of that from outside would mean
   * duplicating the cascade logic here just to prefill it once.
   */
  const pickMember = (value: string) => {
    setMemberId(value);
    const found = customers.find((c) => c.member_id === value) ?? null;
    setMember(found);
    // A known member overwrites the customer fields; an unknown ID leaves
    // whatever was typed alone, so entering a new member is not fought.
    if (found) {
      setCustomerName(found.name);
      setPhone(found.phone ?? "");
      setTaxId(found.tax_id ?? "");
    }
  };

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={disabled}
          title={disabledReason}
          className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {th ? "+ บันทึกการขายใหม่" : "+ New sales record"}
        </button>
        {disabled && disabledReason && (
          <span className="text-xs" style={{ color: "#b45309" }}>
            {disabledReason}
          </span>
        )}
      </div>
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
            {th ? "บันทึกการขาย" : "Sales record"}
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

      <Section title={th ? "ข้อมูลออเดอร์" : "Order"}>
        <Field label={th ? "เลขที่ออเดอร์" : "Order no."} required>
          <input name="order_no" required placeholder="SO-2026-01001" className="field-input uppercase" />
        </Field>
        <Field label={th ? "วันที่ขาย" : "Order date"} required>
          <input name="order_date" type="date" required className="field-input" />
        </Field>
        <Field label={th ? "เวลา" : "Order time"}>
          <input name="order_time" type="time" className="field-input" />
        </Field>
        <Field label={th ? "ช่องทางขาย" : "Channel"} required>
          <select name="channel" required defaultValue="" className="field-input">
            <option value="">{th ? "เลือกช่องทาง" : "Select channel"}</option>
            {SALES_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label={th ? "รหัสออเดอร์ช่องทาง" : "Channel order ID"}>
          <input name="external_order_id" placeholder="SH-884521" className="field-input" />
        </Field>
        <Field label={th ? "รหัสสาขา" : "Branch ID"}>
          <select name="branch_id" defaultValue="" className="field-input">
            <option value="">{th ? "เลือกสาขา" : "Select branch"}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {th ? b.name_th : b.name_en}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title={th ? "ลูกค้า" : "Customer"}>
        <Field
          label={th ? "รหัสสมาชิก" : "Member ID"}
          help={
            th
              ? "เลือกสมาชิกเดิมเพื่อเติมข้อมูลอัตโนมัติ หรือพิมพ์รหัสใหม่เพื่อสร้างลูกค้าใหม่"
              : "Pick an existing member to fill this section, or type a new ID to create one."
          }
        >
          <input
            name="member_id"
            list="member-list"
            value={memberId}
            onChange={(e) => pickMember(e.target.value)}
            placeholder="MEM-0042"
            className="field-input"
          />
          <datalist id="member-list">
            {customers.map((c) => (
              <option key={c.id} value={c.member_id}>
                {c.name}
              </option>
            ))}
          </datalist>
        </Field>

        <Field label={th ? "ชื่อลูกค้า" : "Customer name"} required>
          <input
            name="customer_name"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="field-input"
          />
        </Field>

        <Field label={th ? "เบอร์โทรลูกค้า" : "Customer phone"}>
          <input
            name="customer_phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="081-234-5678"
            className="field-input"
          />
        </Field>

        <Field label={th ? "เลขประจำตัวผู้เสียภาษี" : "Customer Tax ID"}>
          <input
            name="customer_tax_id"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
            placeholder="0105557000789"
            className="field-input"
          />
        </Field>
      </Section>

      <Section title={th ? "ที่อยู่จัดส่ง" : "Shipping address"}>
        <div className="col-span-full grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Field label={th ? "ที่อยู่ 1 — บ้านเลขที่ หมู่บ้าน ชั้น/ห้อง" : "Address 1 — house no., village, unit/floor"}>
            <input
              name="ship_line1"
              defaultValue={member?.addr_line1 ?? ""}
              key={`l1-${member?.id ?? "none"}`}
              placeholder={th ? "123/45 หมู่บ้านสีวลี ชั้น 8" : "123/45 Siwalee Village, Floor 8"}
              className="field-input"
            />
          </Field>
          <Field label={th ? "ที่อยู่ 2 — ซอย หมู่ ถนน" : "Address 2 — soi, moo, street"}>
            <input
              name="ship_line2"
              defaultValue={member?.addr_line2 ?? ""}
              key={`l2-${member?.id ?? "none"}`}
              placeholder={th ? "ซอย 12 หมู่ 3 ถนนสุขุมวิท" : "Soi 12, Moo 3, Sukhumvit Rd"}
              className="field-input"
            />
          </Field>
        </div>

        <AddressPicker
          key={member?.id ?? "blank"}
          lang={lang}
          prefix="ship"
          initial={{
            province: member?.province ?? undefined,
            district: member?.district ?? undefined,
            subdistrict: member?.subdistrict ?? undefined,
            postcode: member?.postcode ?? undefined,
          }}
        />
      </Section>

      <Section title={th ? "รายการสินค้า" : "Line items"} full>
        <div className="col-span-full space-y-2">
          {lines.map((line, index) => (
            <LineItemRow
              key={line.key}
              line={line}
              index={index}
              lang={lang}
              products={products}
              canRemove={lines.length > 1}
              onChange={(next) => setLines((prev) => prev.map((l) => (l.key === next.key ? next : l)))}
              onRemove={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
            />
          ))}

          <button
            type="button"
            onClick={() =>
              setLines((prev) => [
                ...prev,
                { key: Math.max(0, ...prev.map((l) => l.key)) + 1, sku: "", qty: 1, price: 0 },
              ])
            }
            className="text-xs font-medium px-3 py-1.5 rounded-lg"
            style={{ color: "var(--primary)", backgroundColor: "#eff6ff" }}
          >
            {th ? "+ เพิ่มรายการ" : "+ Add line"}
          </button>
        </div>
      </Section>

      <Section title={th ? "ยอดรวมและส่วนลดระดับออเดอร์" : "Order-level charges and discounts"}>
        <Money label={th ? "ค่าจัดส่ง" : "Shipping charge"} name="shipping_charge_incvat" value={shipping} onChange={setShipping} />
        <Money label={th ? "ส่วนลดคูปอง" : "Coupon discount"} name="coupon_discount_incvat" value={coupon} onChange={setCoupon} />
        <Money label={th ? "ส่วนลดแพลตฟอร์ม" : "Platform discount"} name="platform_discount_incvat" value={platform} onChange={setPlatform} />
        <Money label={th ? "ส่วนลดสมาชิก" : "Member discount"} name="member_discount_incvat" value={memberDisc} onChange={setMemberDisc} />
        <Money label={th ? "ส่วนลดจากคะแนน" : "Point discount"} name="point_discount_incvat" value={pointDisc} onChange={setPointDisc} />
        <Field label={th ? "คะแนนที่ใช้" : "Points redeemed"}>
          <input name="point_redeem" type="number" min={0} step="1" defaultValue={0} className="field-input" />
        </Field>
      </Section>

      <Section title={th ? "สถานะและการชำระเงิน" : "Status and payment"}>
        <Field label={th ? "สถานะ" : "Status"}>
          <select name="status" defaultValue="pending" className="field-input">
            {SALES_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]?.[th ? "th" : "en"] ?? s}
              </option>
            ))}
          </select>
        </Field>
        <Field label={th ? "วิธีชำระเงิน" : "Payment method"}>
          <select name="payment_method" defaultValue="" className="field-input">
            <option value="">—</option>
            {PAYMENT_METHODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
        <Field label={th ? "รหัสโปรโมชั่น" : "Promotion ID"}>
          <input name="promotion_id" className="field-input" />
        </Field>
        <Field label={th ? "เลขพัสดุ" : "Tracking no."}>
          <input name="tracking_no" className="field-input" />
        </Field>
      </Section>

      <div
        className="mt-4 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: "var(--muted)" }}
      >
        <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {th ? "รวมรายการสินค้า" : "Line subtotal"}: <strong>{formatTHB(subtotal)}</strong>
          {" · "}
          {th ? "ค่าจัดส่ง" : "shipping"} {formatTHB(shipping)}
          {" · "}
          {th ? "ส่วนลดรวม" : "discounts"} −{formatTHB(coupon + platform + memberDisc + pointDisc)}
        </div>
        <div className="font-mono text-lg font-semibold" style={{ color: "var(--foreground)" }}>
          {th ? "ยอดสุทธิ " : "Grand total "}
          {formatTHB(grandTotal)}
        </div>
      </div>

      {state.error && (
        <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
          {state.error}
        </p>
      )}
      {state.ok && state.created && (
        <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
          {th ? `บันทึกออเดอร์ ${state.created} แล้ว` : `Saved order ${state.created}.`}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <SaveButton lang={lang} disabled={disabled} />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}
        >
          {th ? "ยกเลิก" : "Cancel"}
        </button>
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

function SaveButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกการขาย" : "Save sales record"}
    </button>
  );
}

function Section({
  title,
  children,
  full,
}: {
  title: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <fieldset className="mb-5">
      <legend
        className="text-xs font-semibold uppercase tracking-wide mb-2"
        style={{ color: "var(--muted-foreground)" }}
      >
        {title}
      </legend>
      <div className={full ? "grid grid-cols-1 gap-3" : "grid grid-cols-2 lg:grid-cols-4 gap-3"}>
        {children}
      </div>
    </fieldset>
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

function Money({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <Field label={label}>
      <input
        name={name}
        type="number"
        min={0}
        step="0.01"
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="field-input"
      />
    </Field>
  );
}
