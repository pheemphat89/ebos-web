import { PO_STATUSES, RECEIVE_STATUSES } from "../types/receiving";
import type { PurchaseFilter } from "../services/purchasing.service";
import { PO_STATUS_STYLE, RECEIVE_STATUS_STYLE } from "./status-style";
import type { SupplierRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

/**
 * Date range, supplier, product, both statuses, and free text.
 *
 * A plain GET form, not a client component. The filter state ends up in
 * the URL, which means the back button works, the page can be bookmarked
 * and sent to a colleague, and the CSV link carries exactly the same
 * query — so what you download is what you are looking at. Client-side
 * filtering would put that state somewhere the export could not reach.
 */
export function PurchaseFilters({
  filter,
  suppliers,
  products,
  lang,
  exportHref,
}: {
  filter: PurchaseFilter;
  suppliers: SupplierRow[];
  products: { sku: string; name: string }[];
  lang: Lang;
  exportHref: string;
}) {
  const th = lang === "th";

  return (
    <form
      method="get"
      className="rounded-xl border p-4"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="grid grid-cols-2 lg:grid-cols-7 gap-3 items-end">
        <div>
          <label htmlFor="from" className="filter-label">
            {th ? "สั่งตั้งแต่" : "Ordered from"}
          </label>
          <input id="from" name="from" type="date" defaultValue={filter.from ?? ""} className="filter-input" />
        </div>

        <div>
          <label htmlFor="to" className="filter-label">
            {th ? "ถึง" : "Ordered to"}
          </label>
          <input id="to" name="to" type="date" defaultValue={filter.to ?? ""} className="filter-input" />
        </div>

        <div>
          <label htmlFor="supplier" className="filter-label">
            {th ? "ซัพพลายเออร์" : "Supplier"}
          </label>
          <select id="supplier" name="supplier" defaultValue={filter.supplier ?? "all"} className="filter-input">
            <option value="all">{th ? "ทุกราย" : "All suppliers"}</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="product" className="filter-label">
            {th ? "สินค้า" : "Product"}
          </label>
          <select id="product" name="product" defaultValue={filter.product ?? "all"} className="filter-input">
            <option value="all">{th ? "ทุกสินค้า" : "All products"}</option>
            {products.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.sku} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="poStatus" className="filter-label">
            {th ? "เอกสาร" : "Document"}
          </label>
          <select id="poStatus" name="poStatus" defaultValue={filter.poStatus ?? "all"} className="filter-input">
            <option value="all">{th ? "ทุกสถานะ" : "Any"}</option>
            {PO_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PO_STATUS_STYLE[s][th ? "th" : "en"]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="receiveStatus" className="filter-label">
            {th ? "การรับของ" : "Receiving"}
          </label>
          <select
            id="receiveStatus"
            name="receiveStatus"
            defaultValue={filter.receiveStatus ?? "all"}
            className="filter-input"
          >
            <option value="all">{th ? "ทุกสถานะ" : "Any"}</option>
            {RECEIVE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {RECEIVE_STATUS_STYLE[s][th ? "th" : "en"]}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="search" className="filter-label">
            {th ? "ค้นหา" : "Search"}
          </label>
          <input
            id="search"
            name="search"
            type="search"
            defaultValue={filter.search ?? ""}
            placeholder={th ? "เลขที่ PO, ซัพพลายเออร์, SKU" : "PO no., supplier, SKU"}
            className="filter-input"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <button
          type="submit"
          className="px-4 h-9 rounded-lg text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {th ? "กรอง" : "Filter"}
        </button>
        <a
          href="/execution/purchase-order"
          className="px-3 h-9 inline-flex items-center rounded-lg text-sm font-medium"
          style={{ color: "var(--muted-foreground)" }}
        >
          {th ? "ล้างตัวกรอง" : "Clear"}
        </a>
        <a
          href={exportHref}
          download
          className="px-3 h-9 inline-flex items-center rounded-lg text-sm font-medium whitespace-nowrap sm:ml-auto"
          style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
        >
          {th ? "⤓ ดาวน์โหลด CSV" : "⤓ Download CSV"}
        </a>
      </div>

      <p className="mt-2 text-[11px]" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ช่วงวันที่นับรวมวันเริ่มและวันสิ้นสุด · การกรองตามสินค้าจะแสดงทั้งใบสั่งซื้อ ไม่ใช่เฉพาะบรรทัดที่ตรง เพราะยอดรวมของใบต้องตรงกับที่ซัพพลายเออร์วางบิล · CSV ดาวน์โหลดตามที่กรองไว้ หนึ่งบรรทัดต่อหนึ่งรายการสินค้า"
          : "The date range includes both endpoints · filtering by product keeps the whole order, not just the matching line, so the total on screen still matches what the supplier will invoice · the CSV downloads exactly what is filtered, one row per line item"}
      </p>

      <style>{`
        .filter-label {
          display: block;
          font-size: 12px;
          font-weight: 500;
          margin-bottom: 4px;
          color: var(--muted-foreground);
        }
        .filter-input {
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
      `}</style>
    </form>
  );
}
