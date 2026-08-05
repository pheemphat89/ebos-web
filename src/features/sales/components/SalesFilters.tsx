import { ALL_STATUSES, type SalesFilter } from "../services/sales.service";
import { SALES_CHANNELS } from "../types/sales-attrs";
import type { Lang } from "@/lib/i18n";

const STATUS_LABEL: Record<string, { en: string; th: string }> = {
  pending: { en: "Pending", th: "รอดำเนินการ" },
  processing: { en: "Processing", th: "กำลังดำเนินการ" },
  shipped: { en: "Shipped", th: "จัดส่งแล้ว" },
  delivered: { en: "Delivered", th: "ส่งถึงแล้ว" },
  cancelled: { en: "Cancelled", th: "ยกเลิก" },
  returned: { en: "Returned", th: "ตีกลับ" },
};

/**
 * Date-range, status, channel and text filters.
 *
 * A plain GET form, not a client component. The filter state ends up in
 * the URL, which means the browser back button works, the page can be
 * bookmarked, and the CSV export link below can carry exactly the same
 * query — so what you download is what you are looking at. A client-side
 * filter would put that state somewhere the export could not reach it.
 */
export function SalesFilters({
  filter,
  lang,
  exportHref,
}: {
  filter: SalesFilter;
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
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label htmlFor="from" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ตั้งแต่วันที่" : "From date"}
          </label>
          <input id="from" name="from" type="date" defaultValue={filter.from ?? ""} className="filter-input" />
        </div>

        <div>
          <label htmlFor="to" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ถึงวันที่" : "To date"}
          </label>
          <input id="to" name="to" type="date" defaultValue={filter.to ?? ""} className="filter-input" />
        </div>

        <div>
          <label htmlFor="status" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "สถานะ" : "Status"}
          </label>
          <select id="status" name="status" defaultValue={filter.status ?? "all"} className="filter-input">
            <option value="all">{th ? "ทุกสถานะ" : "All statuses"}</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]?.[th ? "th" : "en"] ?? s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="channel" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ช่องทาง" : "Channel"}
          </label>
          <select id="channel" name="channel" defaultValue={filter.channel ?? "all"} className="filter-input">
            <option value="all">{th ? "ทุกช่องทาง" : "All channels"}</option>
            {SALES_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search" className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ค้นหา" : "Search"}
          </label>
          <input
            id="search"
            name="search"
            type="search"
            defaultValue={filter.search ?? ""}
            placeholder={th ? "เลขที่ ชื่อ เบอร์โทร" : "Order no., name, phone"}
            className="filter-input"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 px-3 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--primary)" }}
          >
            {th ? "กรอง" : "Filter"}
          </button>
          <a
            href={exportHref}
            download
            className="px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap"
            style={{ backgroundColor: "#eff6ff", color: "var(--primary)" }}
          >
            {th ? "⤓ CSV" : "⤓ CSV"}
          </a>
        </div>
      </div>

      <p className="mt-2 text-[11px]" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ช่วงวันที่นับรวมวันเริ่มและวันสิ้นสุด · ปุ่ม CSV ดาวน์โหลดเฉพาะรายการที่กรองอยู่"
          : "The date range includes both endpoints · the CSV button downloads exactly the filtered rows"}
      </p>

      <style>{`
        .filter-input {
          width: 100%;
          padding: 8px 10px;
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
