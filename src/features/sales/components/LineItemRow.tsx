"use client";

import { useMemo, useState } from "react";
import { formatTHB } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { PickerProduct } from "../services/sales.service";

export interface DraftLine {
  key: number;
  sku: string;
  qty: number;
  price: number;
}

/**
 * One line item.
 *
 * The product can be reached two ways, because two kinds of user enter
 * sales: someone who knows the SKU types it into the search, and someone
 * who does not narrows Category, then Model, then picks. Both write to the
 * same field.
 *
 * RRP is read-only and comes from the product master. Selling price is the
 * only price a person types. The gap between them is the discount every
 * downstream report measures, and it only exists if the two are separate
 * numbers with separate sources.
 */
export function LineItemRow({
  line,
  products,
  lang,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  line: DraftLine;
  products: PickerProduct[];
  lang: Lang;
  index: number;
  onChange: (next: DraftLine) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const th = lang === "th";
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [model, setModel] = useState("");

  const selected = products.find((p) => p.sku === line.sku);
  const catLabel = (p: PickerProduct) => (th ? p.category_name_th : p.category_name_en);

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of products) if (!seen.has(p.category_code)) seen.set(p.category_code, catLabel(p));
    return [...seen].map(([code, label]) => ({ code, label }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, th]);

  const models = useMemo(() => {
    const pool = category ? products.filter((p) => p.category_code === category) : products;
    return [...new Set(pool.map((p) => p.model_name))].sort();
  }, [products, category]);

  /**
   * The SKU list narrows by category, model and free text at once. The
   * search matches SKU, product name and model, because a person hunting
   * for "tumbler" should not have to know it is filed under MDS-TUM-350.
   */
  const options = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category && p.category_code !== category) return false;
      if (model && p.model_name !== model) return false;
      if (!needle) return true;
      return (
        p.sku.toLowerCase().includes(needle) ||
        p.product_name.toLowerCase().includes(needle) ||
        p.model_name.toLowerCase().includes(needle)
      );
    });
  }, [products, category, model, search]);

  const lineTotal = line.qty * line.price;
  const rrp = selected?.rrp_price_incvat ?? 0;
  const discount = rrp > 0 ? (rrp - line.price) / rrp : 0;

  const pickSku = (sku: string) => {
    const product = products.find((p) => p.sku === sku);
    onChange({
      ...line,
      sku,
      // Selling price starts at RRP so the common case — no discount —
      // needs no typing. It stays editable, which is the whole point.
      price: product ? product.rrp_price_incvat : 0,
    });
  };

  return (
    <div className="rounded-lg border p-3" style={{ borderColor: "var(--border)", backgroundColor: "var(--muted)" }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>
          {th ? `รายการที่ ${index + 1}` : `Line ${index + 1}`}
        </span>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs px-2 py-0.5 rounded"
            style={{ color: "#dc2626", backgroundColor: "#fee2e2" }}
          >
            {th ? "ลบ" : "Remove"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2">
        <Small label={th ? "ค้นหา" : "Search"}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={th ? "SKU หรือชื่อสินค้า" : "SKU or product name"}
            className="field-input"
          />
        </Small>

        <Small label={th ? "หมวดหมู่" : "Category"}>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setModel("");
            }}
            className="field-input"
          >
            <option value="">{th ? "ทุกหมวดหมู่" : "All categories"}</option>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </Small>

        <Small label={th ? "รุ่น" : "Model"}>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="field-input">
            <option value="">{th ? "ทุกรุ่น" : "All models"}</option>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Small>

        <Small label={th ? "สินค้า (SKU)" : "Product (SKU)"} required>
          <select
            name="line_sku"
            value={line.sku}
            required={index === 0}
            onChange={(e) => pickSku(e.target.value)}
            className="field-input"
          >
            <option value="">
              {options.length === 0
                ? th
                  ? "ไม่พบสินค้า"
                  : "No match"
                : th
                  ? `เลือกสินค้า (${options.length})`
                  : `Select product (${options.length})`}
            </option>
            {options.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.sku} — {p.product_name}
              </option>
            ))}
          </select>
        </Small>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Small label={th ? "ราคาเต็ม (RRP)" : "Full price (RRP)"}>
          {/* Read-only and mirrored into a hidden field: a disabled input
              is not submitted, and this value has to reach the server. */}
          <input
            type="text"
            value={selected ? formatTHB(rrp) : "—"}
            readOnly
            className="field-input opacity-70"
            tabIndex={-1}
          />
          <input type="hidden" name="line_rrp" value={rrp} />
        </Small>

        <Small label={th ? "จำนวน" : "Qty"} required>
          <input
            type="number"
            name="line_qty"
            min={1}
            step="1"
            value={line.qty}
            onChange={(e) => onChange({ ...line, qty: Math.max(1, Number(e.target.value) || 1) })}
            className="field-input"
          />
        </Small>

        <Small label={th ? "ราคาขาย" : "Selling price"} required>
          <input
            type="number"
            name="line_price"
            min={0}
            step="0.01"
            value={line.price}
            onChange={(e) => onChange({ ...line, price: Math.max(0, Number(e.target.value) || 0) })}
            className="field-input"
          />
        </Small>

        <Small label={th ? "รวมรายการนี้" : "Line grand total"}>
          <div
            className="px-3 py-2 rounded-lg text-sm font-mono font-semibold text-right"
            style={{ backgroundColor: "var(--card)", color: "var(--foreground)" }}
          >
            {formatTHB(lineTotal)}
          </div>
        </Small>
      </div>

      {selected && discount > 0.0001 && (
        <p className="mt-1.5 text-[11px]" style={{ color: "#a16207" }}>
          {th
            ? `ลดจากราคาเต็ม ${(discount * 100).toFixed(1)}%`
            : `${(discount * 100).toFixed(1)}% below full price`}
        </p>
      )}
      {selected?.is_premium && (
        <p className="mt-1.5 text-[11px]" style={{ color: "#7c3aed" }}>
          {th
            ? "ของแถม — ไม่นับเป็นจำนวนชิ้นที่ขายบนแดชบอร์ด"
            : "Giveaway — excluded from units sold on the dashboard."}
        </p>
      )}
    </div>
  );
}

function Small({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-[11px] mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
        {label}
        {required && <span className="ml-0.5 text-[#dc2626]">*</span>}
      </label>
      {children}
    </div>
  );
}
