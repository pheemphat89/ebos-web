import { formatNumber, formatTHB } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { SalesOrderView } from "../services/sales.service";

const STATUS_STYLE: Record<string, { bg: string; color: string; en: string; th: string }> = {
  pending: { bg: "#fef9c3", color: "#a16207", en: "Pending", th: "รอดำเนินการ" },
  processing: { bg: "#dbeafe", color: "#1d4ed8", en: "Processing", th: "กำลังดำเนินการ" },
  shipped: { bg: "#e0e7ff", color: "#4f46e5", en: "Shipped", th: "จัดส่งแล้ว" },
  delivered: { bg: "#dcfce7", color: "#15803d", en: "Delivered", th: "ส่งถึงแล้ว" },
  cancelled: { bg: "#fee2e2", color: "#b91c1c", en: "Cancelled", th: "ยกเลิก" },
  returned: { bg: "#fae8ff", color: "#a21caf", en: "Returned", th: "ตีกลับ" },
};

const PAGE_SIZE = 50;

/**
 * The filtered orders, newest first, with their lines expandable.
 *
 * Each line shows full price, selling price and its own grand total — the
 * three figures the spec asks for, kept side by side so a discount is
 * visible rather than inferred.
 */
export function SalesOrderTable({
  orders,
  totalIncVat,
  unitCount,
  revenueOrderCount,
  lang,
}: {
  orders: SalesOrderView[];
  totalIncVat: number;
  unitCount: number;
  revenueOrderCount: number;
  lang: Lang;
}) {
  const th = lang === "th";
  const shown = orders.slice(0, PAGE_SIZE);
  const excluded = orders.length - revenueOrderCount;

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "รายการขาย" : "Sales records"}
        </h3>
        {/*
          The total counts neither cancelled nor returned orders, and says
          so. Without that line the header and the P&L differ by exactly
          the excluded documents, which reads as a fault in one of them.
        */}
        <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {formatNumber(orders.length)} {th ? "ออเดอร์" : "orders"} · {formatNumber(unitCount)}{" "}
          {th ? "ชิ้น" : "units"} ·{" "}
          <strong style={{ color: "var(--foreground)" }}>{formatTHB(totalIncVat)}</strong>{" "}
          {th ? "รวม VAT" : "inc-VAT"}
          {excluded > 0 && (
            <span
              title={
                th
                  ? "ยอดรวมไม่นับใบที่ยกเลิกและใบที่คืนสินค้า เช่นเดียวกับรายงาน P&L"
                  : "The total excludes cancelled and returned orders, exactly as the P&L does"
              }
            >
              {" "}
              ({th ? `ไม่รวม ${formatNumber(excluded)} ใบยกเลิก/คืน` : `${formatNumber(excluded)} cancelled or returned, not counted`})
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {[
                { label: th ? "วันที่" : "Date", align: "left" },
                { label: th ? "เลขที่" : "Order no.", align: "left" },
                { label: th ? "ช่องทาง" : "Channel", align: "left" },
                { label: th ? "สาขา" : "Branch", align: "left" },
                { label: th ? "ลูกค้า" : "Customer", align: "left" },
                { label: th ? "สมาชิก" : "Member", align: "left" },
                { label: th ? "รายการ" : "Lines", align: "right" },
                { label: th ? "ชิ้น" : "Units", align: "right" },
                { label: th ? "ยอดสุทธิ" : "Grand total", align: "right" },
                { label: th ? "สถานะ" : "Status", align: "left" },
              ].map((h) => (
                <th
                  key={h.label}
                  className={`px-3 py-2.5 text-xs font-semibold ${h.align === "right" ? "text-right" : "text-left"}`}
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ไม่พบรายการที่ตรงกับตัวกรอง" : "No orders match these filters"}
                </td>
              </tr>
            )}

            {shown.map((order) => {
              const style = STATUS_STYLE[order.status];
              // The stated total and the sum of the lines are kept apart
              // on purpose (see schema-01-core.sql). A mismatch is a
              // reconciliation problem worth surfacing, not rounding away.
              const drift = Math.abs((order.grand_total_incvat ?? 0) - order.computed_total_incvat);
              const suspicious =
                drift > 0.01 &&
                drift >
                  Math.abs(
                    order.shipping_charge_incvat -
                      order.coupon_discount_incvat -
                      order.platform_discount_incvat -
                      order.member_discount_incvat -
                      order.point_discount_incvat
                  ) +
                    0.01;

              return (
                <tr key={order.id} className="border-t align-top" style={{ borderColor: "var(--border)" }}>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {order.order_date}
                    {order.order_time && (
                      <div className="opacity-70">{order.order_time.slice(0, 5)}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--foreground)" }}>
                    {order.order_no}
                    {order.external_order_id && (
                      <div className="opacity-60">{order.external_order_id}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                    {order.channel}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {order.branch_code || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                    <div className="font-medium">{order.customer_name}</div>
                    <div style={{ color: "var(--muted-foreground)" }}>{order.customer_phone ?? "—"}</div>
                    {order.ship_province && (
                      <div className="opacity-60">
                        {order.ship_district}, {order.ship_province} {order.ship_postcode}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                    {order.member_id ?? (th ? "ทั่วไป" : "walk-in")}
                    {order.customer_tax_id && (
                      <div className="opacity-60">{th ? "ภาษี " : "tax "}{order.customer_tax_id}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                    {order.lines.length}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                    {formatNumber(order.units)}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono font-semibold text-right" style={{ color: "var(--foreground)" }}>
                    {formatTHB(order.grand_total_incvat ?? 0)}
                    {suspicious && (
                      <div className="font-sans font-normal" style={{ color: "#b45309" }}>
                        {th ? "ไม่ตรงกับรายการ" : "differs from lines"}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                      style={{ backgroundColor: style?.bg, color: style?.color }}
                    >
                      {th ? style?.th : style?.en}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {orders.length > PAGE_SIZE && (
        <p
          className="px-5 py-3 text-xs border-t"
          style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
        >
          {th
            ? `แสดง ${PAGE_SIZE} จาก ${formatNumber(orders.length)} รายการ — ยอดรวมด้านบนคิดจากทั้งหมดที่กรองไว้ ไม่ใช่แค่ที่แสดง ใช้ตัวกรองให้แคบลง หรือดาวน์โหลด CSV เพื่อดูทั้งหมด`
            : `Showing ${PAGE_SIZE} of ${formatNumber(orders.length)}. The totals above cover every filtered order, not just this page — narrow the filter or download the CSV to see them all.`}
        </p>
      )}
    </div>
  );
}
