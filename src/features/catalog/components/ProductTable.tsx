import type { Lang } from "@/lib/i18n";
import { formatNumber, formatTHB } from "@/lib/format";
import type { ProductView } from "../services/catalog.service";

/**
 * The product master, read back.
 *
 * A create form with no list beside it gives no way to tell a successful
 * save from a silent one, and no way to see the SKU you are about to
 * duplicate.
 */
export function ProductTable({ rows, lang }: { rows: ProductView[]; lang: Lang }) {
  const th = lang === "th";

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "สินค้าทั้งหมด" : "Product master"}
        </h3>
        <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {rows.length} {th ? "รายการ" : "products"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {[
                th ? "SKU" : "SKU",
                th ? "ชื่อสินค้า" : "Product",
                th ? "หมวดหมู่" : "Category",
                th ? "แผนก" : "Division",
                th ? "หน่วย" : "Unit",
                th ? "ซัพพลายเออร์" : "Supplier",
                th ? "RRP (รวม VAT)" : "RRP inc-VAT",
                th ? "ต้นทุน (ไม่รวม VAT)" : "Cost ex-VAT",
                th ? "อัตรากำไร" : "Margin",
                th ? "MFD / EXP" : "MFD / EXP",
              ].map((h, i) => (
                <th
                  key={h + i}
                  className={`px-3 py-2.5 text-xs font-semibold ${i >= 6 && i <= 8 ? "text-right" : "text-left"}`}
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ยังไม่มีสินค้า" : "No products yet"}
                </td>
              </tr>
            )}
            {rows.map((p) => {
              // Margin compares like with like: RRP is inc-VAT, so it is
              // brought down to ex-VAT before the cost is subtracted.
              // Skipping that step flatters every margin by about seven points.
              const exVatPrice = p.rrp_price_incvat / 1.07;
              const margin = exVatPrice > 0 ? (exVatPrice - p.standard_cost_exvat) / exVatPrice : null;

              return (
                <tr key={p.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--foreground)" }}>
                    {p.sku}
                    {p.is_premium && (
                      <span
                        className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: "#f5f3ff", color: "#7c3aed" }}
                      >
                        {th ? "ของแถม" : "gift"}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                    <div className="font-medium">{p.product_name}</div>
                    <div style={{ color: "var(--muted-foreground)" }}>{p.model_name}</div>
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted-foreground)" }}>
                    {th ? p.category_name_th : p.category_name_en}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted-foreground)" }}>
                    {th ? p.division_name_th : p.division_name_en}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted-foreground)" }}>
                    {p.unit_code}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted-foreground)" }}>
                    {p.supplier_code}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--foreground)" }}>
                    {formatTHB(p.rrp_price_incvat)}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                    {formatTHB(p.standard_cost_exvat)}
                  </td>
                  <td
                    className="px-3 py-2.5 text-xs font-mono text-right"
                    style={{ color: margin !== null && margin < 0.2 ? "#b91c1c" : "var(--foreground)" }}
                  >
                    {margin === null ? "—" : `${formatNumber(margin * 100)}%`}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {p.mfd ?? "—"} / {p.exp ?? "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
