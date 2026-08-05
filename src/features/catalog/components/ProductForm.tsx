"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Lang } from "@/lib/i18n";
import type { BranchRow, LookupRow, SupplierRow } from "@/database/types/database.types";
import {
  createLookupAction,
  createProductAction,
  createSupplierAction,
} from "../actions/catalog.actions";
import { idleState, type ActionState } from "../actions/state";

type SectionId = "basic" | "classification" | "pricing" | "inventory" | "dates" | "description";

function Section({
  id,
  collapsed,
  onToggle,
  title,
  children,
}: {
  id: SectionId;
  collapsed: Set<SectionId>;
  onToggle: (id: SectionId) => void;
  title: string;
  children: React.ReactNode;
}) {
  const isCollapsed = collapsed.has(id);
  return (
    <div>
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="w-full flex items-center gap-2 mb-3 py-2 px-3 rounded-lg hover:opacity-75 transition"
        style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}
      >
        <span style={{ fontSize: "10px", color: "var(--primary)", width: "12px", textAlign: "center" }}>
          {isCollapsed ? "▶" : "▼"}
        </span>
        <h4 className="font-semibold text-sm">{title}</h4>
      </button>
      {!isCollapsed && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">{children}</div>}
    </div>
  );
}

interface Props {
  lang: Lang;
  categories: LookupRow[];
  divisions: LookupRow[];
  units: LookupRow[];
  suppliers: SupplierRow[];
  branches: BranchRow[];
  disabled?: boolean;
  /** Shown beside the save button when it is off, so it explains itself. */
  disabledReason?: string;
}

type AddKind = "category" | "division" | "unit" | "supplier";

/**
 * Manual product entry.
 *
 * Category, Division, Unit and Supplier are dropdowns backed by their own
 * tables, each with a "+ add" that writes a new option and returns to the
 * form. That is the whole reason those four are tables rather than text
 * columns: an option added here is the same option the Product
 * Configuration screen lists, because there is only one list.
 *
 * The add dialog is a sibling of the product form, not a child. Nesting
 * one form inside another is invalid HTML and browsers resolve it by
 * dropping the inner one — the button would simply do nothing.
 */
export function ProductForm({
  lang,
  categories,
  divisions,
  units,
  suppliers,
  disabled,
  disabledReason,
}: Props) {
  const th = lang === "th";
  const [state, formAction] = useActionState(createProductAction, idleState);
  const [adding, setAdding] = useState<AddKind | null>(null);
  const [collapsed, setCollapsed] = useState<Set<SectionId>>(
    new Set(["basic", "classification", "pricing", "inventory", "dates", "description"])
  );
  const [formExpanded, setFormExpanded] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const label = (row: LookupRow) => (th ? row.name_th : row.name_en);

  const toggleSection = (id: SectionId) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {!formExpanded && (
        <button
          type="button"
          onClick={() => setFormExpanded(true)}
          className="w-full py-3 px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--primary)" }}
        >
          <span>+</span>
          <span>{th ? "สินค้าใหม่" : "New product"}</span>
        </button>
      )}

      {formExpanded && (
        <form
          ref={formRef}
          action={formAction}
          className="rounded-xl border p-5"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
                {th ? "สร้างสินค้า" : "Create product"}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                {th ? "ช่องที่มี " : "Fields marked "}
                <span className="text-[#dc2626]">*</span>
                {th ? " เป็นช่องบังคับ" : " are required"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormExpanded(false)}
              className="mt-0 text-lg leading-none"
              style={{ color: "var(--muted-foreground)" }}
            >
              ✕
            </button>
          </div>

        <Section id="basic" collapsed={collapsed} onToggle={toggleSection} title={th ? "ข้อมูลพื้นฐาน" : "Basic info"}>
          <Field label={th ? "รหัสสินค้า (SKU)" : "SKU"} required>
            <input name="sku" required placeholder="COF-ARB-250" className="field-input uppercase" />
          </Field>

          <Field label={th ? "บาร์โค้ด" : "Barcode"}>
            <input name="barcode" placeholder="8850001000012" className="field-input" />
          </Field>

          <Field label={th ? "ชื่อรุ่น" : "Model name"} required>
            <input name="model_name" required className="field-input" />
          </Field>

          <Field label={th ? "ชื่อสินค้า" : "Product name"} required>
            <input name="product_name" required className="field-input" />
          </Field>
        </Section>

        <Section id="classification" collapsed={collapsed} onToggle={toggleSection} title={th ? "การจำแนก" : "Classification"}>
          <SelectWithAdd
            label={th ? "หมวดหมู่" : "Category"}
            name="category_id"
            required
            options={categories.map((c) => ({ value: c.id, text: `${c.code} — ${label(c)}` }))}
            placeholder={th ? "เลือกหมวดหมู่" : "Select category"}
            addLabel={th ? "+ เพิ่ม" : "+ Add"}
            onAdd={() => setAdding("category")}
          />

          <SelectWithAdd
            label={th ? "แผนก" : "Division"}
            name="division_id"
            options={divisions.map((d) => ({ value: d.id, text: `${d.code} — ${label(d)}` }))}
            placeholder={th ? "เลือกแผนก" : "Select division"}
            addLabel={th ? "+ เพิ่ม" : "+ Add"}
            onAdd={() => setAdding("division")}
          />

          <SelectWithAdd
            label={th ? "หน่วยนับ" : "Unit"}
            name="unit_id"
            required
            options={units.map((u) => ({ value: u.id, text: `${u.code} — ${label(u)}` }))}
            placeholder={th ? "เลือกหน่วย" : "Select unit"}
            addLabel={th ? "+ เพิ่ม" : "+ Add"}
            onAdd={() => setAdding("unit")}
          />

          <SelectWithAdd
            label={th ? "รหัสซัพพลายเออร์" : "Supplier code"}
            name="supplier_id"
            options={suppliers.map((s) => ({ value: s.id, text: `${s.code} — ${s.name}` }))}
            placeholder={th ? "เลือกซัพพลายเออร์" : "Select supplier"}
            addLabel={th ? "+ เพิ่ม" : "+ Add"}
            onAdd={() => setAdding("supplier")}
          />
        </Section>

        <Section id="pricing" collapsed={collapsed} onToggle={toggleSection} title={th ? "การกำหนดราคา" : "Pricing"}>
          <Field
            label={th ? "ราคาแนะนำ RRP (รวม VAT)" : "RRP (inc-VAT)"}
            help={
              th
                ? "ระบบดึงค่านี้ไปเติมในรายการขายอัตโนมัติ"
                : "Auto-filled onto sales lines as the full price."
            }
          >
            <input name="rrp_price_incvat" type="number" step="0.01" min="0" defaultValue="0" className="field-input" />
          </Field>

          <Field label={th ? "ต้นทุนมาตรฐาน (ไม่รวม VAT)" : "Standard cost (ex-VAT)"}>
            <input name="standard_cost_exvat" type="number" step="0.01" min="0" defaultValue="0" className="field-input" />
          </Field>
        </Section>

        <Section id="inventory" collapsed={collapsed} onToggle={toggleSection} title={th ? "สินค้าคงคลัง" : "Inventory"}>
          <Field label={th ? "วิธีคิดสต็อก" : "Inventory model"}>
            <select name="inventory_model" defaultValue="FIFO" className="field-input">
              {["FIFO", "FEFO", "LIFO", "AVERAGE"].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>

          <Field label={th ? "จุดสั่งซื้อซ้ำ" : "Reorder point"}>
            <input name="reorder_point" type="number" step="1" min="0" defaultValue="0" className="field-input" />
          </Field>

          <Field label={th ? "ของแถม / พรีเมียม" : "Premium / giveaway"} help={th ? "ไม่นับรวมในจำนวนชิ้นที่ขาย" : "Excluded from units sold."}>
            <select name="is_premium" defaultValue="no" className="field-input">
              <option value="no">{th ? "ไม่ใช่" : "No"}</option>
              <option value="yes">{th ? "ใช่" : "Yes"}</option>
            </select>
          </Field>
        </Section>

        <Section id="dates" collapsed={collapsed} onToggle={toggleSection} title={th ? "วันที่" : "Dates"}>
          <DateField name="mfd" label={th ? "วันที่ผลิต (MFD)" : "MFD"} lang={lang} />
          <DateField name="exp" label={th ? "วันหมดอายุ (EXP)" : "EXP"} lang={lang} />
        </Section>

        <Section id="description" collapsed={collapsed} onToggle={toggleSection} title={th ? "รายละเอียด" : "Description"}>
          <div className="sm:col-span-2">
            <Field label={th ? "รายละเอียด" : "Description"}>
              <textarea name="description" rows={2} className="field-input" />
            </Field>
          </div>
        </Section>

        {state.error && (
          <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
            {state.error}
          </p>
        )}
        {state.ok && state.created && (
          <p className="mt-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
            {th ? `บันทึกสินค้า ${state.created} แล้ว` : `Saved product ${state.created}.`}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <SubmitButton lang={lang} disabled={disabled} reason={disabledReason} />
          <button
            type="reset"
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}
          >
            {th ? "ล้างฟอร์ม" : "Clear"}
          </button>
          {disabled && disabledReason && (
            <span className="text-xs" style={{ color: "#b45309" }}>
              {disabledReason}
            </span>
          )}
        </div>
        </form>
      )}

      {adding && <AddDialog kind={adding} lang={lang} onClose={() => setAdding(null)} />}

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
    </div>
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
      {pending ? (th ? "กำลังบันทึก…" : "Saving…") : th ? "บันทึกสินค้า" : "Save product"}
    </button>
  );
}

/**
 * A date input that opens its calendar when the field is clicked, not only
 * when the small icon at its right edge is hit. showPicker() is the
 * supported way to do that; it throws if the browser refuses, so the call
 * is guarded rather than allowed to break the click handler.
 */
function DateField({ name, label, lang }: { name: string; label: string; lang: Lang }) {
  const ref = useRef<HTMLInputElement>(null);
  const th = lang === "th";
  return (
    <Field label={label} help={th ? "คลิกเพื่อเปิดปฏิทิน" : "Click the field to open the calendar"}>
      <input
        ref={ref}
        name={name}
        type="date"
        className="field-input cursor-pointer"
        onClick={() => {
          try {
            ref.current?.showPicker();
          } catch {
            // Firefox and older Safari fall back to the native icon.
          }
        }}
      />
    </Field>
  );
}

function SelectWithAdd({
  label,
  name,
  options,
  placeholder,
  addLabel,
  onAdd,
  required,
}: {
  label: string;
  name: string;
  options: { value: string; text: string }[];
  placeholder: string;
  addLabel: string;
  onAdd: () => void;
  required?: boolean;
}) {
  return (
    <Field label={label} required={required}>
      <div className="flex gap-2">
        <select name={name} required={required} defaultValue="" className="field-input">
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.text}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onAdd}
          className="shrink-0 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap"
          style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
        >
          {addLabel}
        </button>
      </div>
    </Field>
  );
}

function AddDialog({ kind, lang, onClose }: { kind: AddKind; lang: Lang; onClose: () => void }) {
  const th = lang === "th";
  const isSupplier = kind === "supplier";
  const [state, action] = useActionState<ActionState, FormData>(
    isSupplier ? createSupplierAction : createLookupAction,
    idleState
  );

  const title = th
    ? { category: "เพิ่มหมวดหมู่", division: "เพิ่มแผนก", unit: "เพิ่มหน่วยนับ", supplier: "เพิ่มซัพพลายเออร์" }[kind]
    : { category: "Add category", division: "Add division", unit: "Add unit", supplier: "Add supplier" }[kind];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="w-full max-w-sm rounded-2xl p-5 shadow-xl" style={{ backgroundColor: "var(--card)" }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full text-sm"
            style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
          >
            ✕
          </button>
        </div>

        <form action={action} className="space-y-3">
          {!isSupplier && <input type="hidden" name="kind" value={kind} />}

          <Field label={th ? "รหัส" : "Code"} required>
            <input name="code" required className="field-input uppercase" placeholder={isSupplier ? "SUP-006" : "SNACK"} />
          </Field>

          {isSupplier ? (
            <>
              <Field label={th ? "ชื่อซัพพลายเออร์" : "Supplier name"} required>
                <input name="name" required className="field-input" />
              </Field>
              <Field label={th ? "ผู้ติดต่อ" : "Contact"}>
                <input name="contact_name" className="field-input" />
              </Field>
              <Field label={th ? "โทรศัพท์" : "Phone"}>
                <input name="phone" className="field-input" />
              </Field>
              <Field
                label={th ? "เครดิตเทอม (วัน)" : "Payment terms (days)"}
                help={th ? "ใบสั่งซื้อจะดึงค่านี้มาแสดงแบบอ่านอย่างเดียว" : "Purchase orders read this value; it is not editable there."}
              >
                <input name="payment_terms_days" type="number" min="0" defaultValue="30" className="field-input" />
              </Field>
            </>
          ) : (
            <>
              <Field label={th ? "ชื่อ (อังกฤษ)" : "Name (English)"} required>
                <input name="name_en" required className="field-input" />
              </Field>
              <Field label={th ? "ชื่อ (ไทย)" : "Name (Thai)"}>
                <input name="name_th" className="field-input" />
              </Field>
            </>
          )}

          {state.error && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
              {state.error}
            </p>
          )}
          {state.ok && (
            <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
              {th ? `เพิ่ม ${state.created} แล้ว — เลือกได้จากรายการ` : `Added ${state.created} — pick it from the list.`}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-lg text-sm font-medium"
              style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}
            >
              {state.ok ? (th ? "เสร็จสิ้น" : "Done") : th ? "ยกเลิก" : "Cancel"}
            </button>
            <AddSubmit lang={lang} />
          </div>
        </form>
      </div>
    </div>
  );
}

function AddSubmit({ lang }: { lang: Lang }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex-1 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังเพิ่ม…" : "Adding…") : th ? "เพิ่ม" : "Add"}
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
