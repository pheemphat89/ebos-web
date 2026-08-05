import type { Lang } from "@/lib/i18n";
import type { LookupRow } from "@/database/types/database.types";

export interface ProductFilter {
  category?: string;
  division?: string;
  search?: string;
}

export function ProductFilters({
  filter,
  lang,
  categories,
  divisions,
  exportHref,
}: {
  filter: ProductFilter;
  lang: Lang;
  categories: LookupRow[];
  divisions: LookupRow[];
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "หมวดหมู่" : "Category"}
          </span>
          <select name="category" defaultValue={filter.category ?? ""} className={field} style={style}>
            <option value="">{th ? "ทั้งหมด" : "All categories"}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.code}>
                {c.code} — {th ? c.name_th : c.name_en}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "แผนก" : "Division"}
          </span>
          <select name="division" defaultValue={filter.division ?? ""} className={field} style={style}>
            <option value="">{th ? "ทั้งหมด" : "All divisions"}</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.code}>
                {d.code} — {th ? d.name_th : d.name_en}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ค้นหา" : "Search"}
          </span>
          <input
            type="search"
            name="search"
            defaultValue={filter.search ?? ""}
            placeholder={th ? "SKU หรือชื่อสินค้า" : "SKU or product name"}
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
          href="/execution/product"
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
