import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getSalesOrder } from "@/features/sales/services/sales.repository";
import { SoStatusActions } from "@/features/sales/components/so-status-actions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatTHB } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

const STATUS_VARIANTS = { draft: "neutral", confirmed: "warning", fulfilled: "success", cancelled: "danger" } as const;

export default async function SalesOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await requireDashboardSession();
  const [order, locale] = await Promise.all([getSalesOrder(data.companyId, id), getLocale()]);
  if (!order) notFound();
  const t = locale === "th";
  const { totals } = order;

  const meta = [order.channel, order.branch, order.order_time?.slice(0, 5), order.promotion_id]
    .filter(Boolean)
    .join(" · ");

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/sales"
    >
      <Link href={"/sales" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        {t ? "← กลับไปหน้าการขาย" : "← Back to sales"}
      </Link>

      <div className="mb-6 mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-[var(--font-mono)] text-xl font-semibold text-[var(--color-ink)]">{order.order_no}</h1>
            <Badge variant={STATUS_VARIANTS[order.status]}>{order.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {order.customer_name} · {order.order_date}
            {meta && ` · ${meta}`}
          </p>
        </div>
        <SoStatusActions id={order.id} status={order.status} />
      </div>

      {order.status === "fulfilled" && (
        <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-success-subtle)] px-3 py-2 text-xs text-[var(--color-success)]">
          {t ? "จัดส่งแล้ว — ตัดสต็อกทุกรายการเรียบร้อย" : "Fulfilled — stock was deducted for every line."}
        </p>
      )}

      {!order.reconciliation.ok && (
        <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {t
            ? `ยอดรวมไม่ตรงกัน: ต้นทางระบุ ${formatTHB(order.grand_total_incvat ?? 0)} แต่คำนวณจากรายการได้ ${formatTHB(totals.netIncVat)} (ต่างกัน ${formatTHB(order.reconciliation.difference)}) — อาจมีคอลัมน์ส่วนลดหรือค่าจัดส่งที่ยังไม่ได้นำเข้า`
            : `Grand Total mismatch: the source stated ${formatTHB(order.grand_total_incvat ?? 0)} but the lines compute to ${formatTHB(totals.netIncVat)} (off by ${formatTHB(order.reconciliation.difference)}) — a discount or charge column may be missing from the feed.`}
        </p>
      )}

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
                <TableHead className="text-right">{t ? "จำนวน" : "Quantity"}</TableHead>
                <TableHead className="text-right">{t ? "ราคาปกติ" : "RRP"}</TableHead>
                <TableHead className="text-right">{t ? "ราคาขาย (รวม VAT)" : "Unit price (inc-VAT)"}</TableHead>
                <TableHead className="text-right">{t ? "ส่วนลดสินค้า" : "Product discount"}</TableHead>
                <TableHead className="text-right">{t ? "รวม (รวม VAT)" : "Line total (inc-VAT)"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className="font-[var(--font-mono)] text-xs">{line.sku}</TableCell>
                  <TableCell>{line.productName}</TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">{line.quantity}</TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                    {line.rrp_price_incvat === null ? "—" : formatTHB(line.rrp_price_incvat)}
                  </TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">
                    {formatTHB(line.unit_price_incvat)}
                  </TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                    {line.product_discount_incvat === 0 ? "—" : `-${formatTHB(line.product_discount_incvat)}`}
                  </TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.lineIncVat)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="mt-4 flex flex-col items-end gap-1 text-sm">
        <TotalRow label={t ? "รวมก่อนส่วนลด (รวม VAT)" : "Gross (inc-VAT)"} value={totals.grossIncVat} />
        {totals.productDiscountIncVat > 0 && (
          <TotalRow label={t ? "ส่วนลดสินค้า" : "Product discount"} value={-totals.productDiscountIncVat} />
        )}
        {totals.orderDiscountIncVat > 0 && (
          <TotalRow label={t ? "ส่วนลดระดับคำสั่งซื้อ" : "Order discounts"} value={-totals.orderDiscountIncVat} />
        )}
        {totals.shippingIncVat > 0 && (
          <TotalRow label={t ? "ค่าจัดส่ง" : "Shipping"} value={totals.shippingIncVat} />
        )}
        <div className="my-1 h-px w-56 bg-[var(--color-border)]" />
        {/* Ex-VAT leads: it is the figure comparable to product cost. */}
        <TotalRow label={t ? "รายได้ (ไม่รวม VAT)" : "Revenue (ex-VAT)"} value={totals.subtotalExVat} strong />
        <TotalRow label="VAT (7%)" value={totals.vatAmount} />
        <TotalRow label={t ? "ยอดที่ลูกค้าจ่าย (รวม VAT)" : "Customer pays (inc-VAT)"} value={totals.netIncVat} strong />
        {order.point_redeem > 0 && (
          <span className="text-xs text-[var(--color-ink-muted)]">
            {t ? `ใช้แต้ม ${order.point_redeem} แต้ม` : `${order.point_redeem} points redeemed`}
          </span>
        )}
      </div>
    </AppShell>
  );
}

function TotalRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <span className="text-[var(--color-ink-muted)]">
      {label}:{" "}
      <span className={`font-[var(--font-mono)] ${strong ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-ink)]"}`}>
        {formatTHB(value)}
      </span>
    </span>
  );
}
