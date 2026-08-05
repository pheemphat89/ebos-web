import { AGEING_BUCKETS, AGEING_LABEL } from "@/domain/period";
import { KIND_LABEL, LEDGER_STATUSES, STATUS_STYLE } from "../types/ledger";
import type { LedgerFilter } from "../services/ledger.service";
import type { Lang } from "@/lib/i18n";

/**
 * A plain GET form, deliberately.
 *
 * The filter lands in the URL, so the back button works, a filtered view
 * can be sent to whoever has to chase it, and the export link carries
 * exactly the same query as the page.
 */
export function LedgerFilters({
  filter,
  lang,
  exportHref,
}: {
  filter: LedgerFilter;
  lang: Lang;
  exportHref: string;
}) {
  const th = lang === "th";

  const field = "h-9 px-2 rounded-lg border text-sm w-full";
  const style = {
    backgroundColor: "var(--muted)",
    borderColor: "var(--border)",
    color: "var(--foreground)",
  };

  return (
    <form
      method="get"
      className="rounded-xl border p-3 sm:p-4"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-3">
        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ประเภท" : "Type"}
          </span>
          <select name="kind" defaultValue={filter.kind ?? "all"} className={field} style={style}>
            <option value="all">{th ? "ทั้งหมด" : "All"}</option>
            <option value="ar">{KIND_LABEL.ar[lang]}</option>
            <option value="ap">{KIND_LABEL.ap[lang]}</option>
          </select>
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "สถานะ" : "Status"}
          </span>
          <select name="status" defaultValue={filter.status ?? "all"} className={field} style={style}>
            <option value="all">{th ? "ทั้งหมด" : "All"}</option>
            {LEDGER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_STYLE[status][th ? "th" : "en"]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "อายุหนี้" : "Ageing"}
          </span>
          <select name="bucket" defaultValue={filter.bucket ?? "all"} className={field} style={style}>
            <option value="all">{th ? "ทั้งหมด" : "All"}</option>
            {AGEING_BUCKETS.map((bucket) => (
              <option key={bucket} value={bucket}>
                {AGEING_LABEL[bucket][lang]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ครบกำหนดตั้งแต่" : "Due from"}
          </span>
          <input type="date" name="from" defaultValue={filter.from ?? ""} className={field} style={style} />
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ถึง" : "Due to"}
          </span>
          <input type="date" name="to" defaultValue={filter.to ?? ""} className={field} style={style} />
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ค้นหา" : "Search"}
          </span>
          <input
            type="search"
            name="search"
            defaultValue={filter.search ?? ""}
            placeholder={th ? "เลขที่ / คู่ค้า" : "Doc no. or name"}
            className={field}
            style={style}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        <button
          type="submit"
          className="h-9 px-4 rounded-lg text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {th ? "กรอง" : "Apply"}
        </button>
        <a
          href="/execution/ar-ap"
          className="h-9 px-3 rounded-lg border text-sm font-medium flex items-center"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          {th ? "ล้าง" : "Clear"}
        </a>
        <a
          href={exportHref}
          className="h-9 px-3 rounded-lg border text-sm font-medium flex items-center sm:ml-auto"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          {th ? "ดาวน์โหลด CSV" : "Download CSV"}
        </a>
      </div>
    </form>
  );
}
