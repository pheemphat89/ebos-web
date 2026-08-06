import Link from "next/link";
import type { Lang } from "@/lib/i18n";

export interface CustomerListFilter {
  search?: string;
  status?: string;
}

export function CustomerFilters({
  filter,
  lang,
  exportHref,
}: {
  filter: CustomerListFilter;
  lang: Lang;
  exportHref: string;
}) {
  const th = lang === "th";

  const field = "h-9 px-2 rounded-lg border text-sm w-full";
  const style = { backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" };

  return (
    <form
      method="get"
      className="rounded-xl border p-3 sm:p-4"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
        <label className="block sm:col-span-2">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ค้นหา" : "Search"}
          </span>
          <input
            type="search"
            name="search"
            defaultValue={filter.search ?? ""}
            placeholder={th ? "ชื่อ, เบอร์โทร, รหัสสมาชิก" : "Name, phone, member ID"}
            className={field}
            style={style}
          />
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "สถานะ" : "Status"}
          </span>
          <select name="status" defaultValue={filter.status ?? "all"} className={field} style={style}>
            <option value="all">{th ? "ทุกสถานะ" : "All statuses"}</option>
            <option value="no_orders">{th ? "ยังไม่ซื้อ" : "Not purchased yet"}</option>
            <option value="new">{th ? "ลูกค้าใหม่" : "New"}</option>
            <option value="active">{th ? "ลูกค้าประจำ" : "Active"}</option>
            <option value="lapsed">{th ? "หายไปนาน" : "Lapsed"}</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        <button
          type="submit"
          className="h-9 px-4 rounded-lg text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {th ? "กรอง" : "Filter"}
        </button>
        <Link
          href="/execution/customers"
          className="h-9 px-4 rounded-lg text-sm font-medium flex items-center"
          style={{ color: "var(--muted-foreground)" }}
        >
          {th ? "ล้างตัวกรอง" : "Clear"}
        </Link>
        <a
          href={exportHref}
          className="h-9 px-3 rounded-lg border text-sm font-medium flex items-center sm:ml-auto"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          {th ? "⤓ ดาวน์โหลด CSV" : "⤓ Download CSV"}
        </a>
      </div>
    </form>
  );
}
