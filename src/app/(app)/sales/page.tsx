import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listSalesOrders } from "@/features/sales/services/sales.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatTHB } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

const STATUS_VARIANTS = { draft: "neutral", confirmed: "warning", fulfilled: "success", cancelled: "danger" } as const;
const STATUS_LABELS: Record<string, { en: string; th: string }> = {
  draft: { en: "draft", th: "ฉบับร่าง" },
  confirmed: { en: "confirmed", th: "ยืนยันแล้ว" },
  fulfilled: { en: "fulfilled", th: "จัดส่งแล้ว" },
  cancelled: { en: "cancelled", th: "ยกเลิก" },
};

export default async function SalesPage() {
  const { data } = await requireDashboardSession();
  const [orders, locale] = await Promise.all([listSalesOrders(data.companyId), getLocale()]);
  const t = locale === "th";

  const revenueExVat = orders
    .filter((o) => o.status === "fulfilled")
    .reduce((sum, o) => sum + o.totals.subtotalExVat, 0);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/sales"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "ขาย & พยากรณ์" : "Sales & forecast"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t ? `คำสั่งขาย ${orders.length} รายการ · รายได้ที่จัดส่งแล้ว (ไม่รวม VAT): ` : `${orders.length} order${orders.length === 1 ? "" : "s"} · Fulfilled revenue (ex-VAT): `}
            <span className="font-[var(--font-mono)] font-semibold text-[var(--color-ink)]">{formatTHB(revenueExVat)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={"/sales/import" as never} className={buttonVariants({ variant: "outline" })}>
            {t ? "นำเข้า CSV" : "Import CSV"}
          </Link>
          <Link href={"/sales/new" as never} className={buttonVariants({ variant: "brand" })}>
            {t ? "+ คำสั่งขายใหม่" : "+ New sales order"}
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีคำสั่งขาย" : "No sales orders yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "เลขที่คำสั่งซื้อ" : "Order #"}</TableHead>
              <TableHead>{t ? "ลูกค้า" : "Customer"}</TableHead>
              <TableHead>{t ? "วันที่" : "Date"}</TableHead>
              <TableHead>{t ? "รายการ" : "Lines"}</TableHead>
              <TableHead className="text-right">{t ? "รวม (ไม่รวม VAT)" : "Total (ex-VAT)"}</TableHead>
              <TableHead className="text-right">{t ? "รวม (รวม VAT)" : "Total (inc-VAT)"}</TableHead>
              <TableHead>{t ? "สถานะ" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>
                  <Link
                    href={`/sales/${o.id}` as never}
                    className="font-[var(--font-mono)] text-xs font-medium hover:text-[var(--color-warning)] hover:underline"
                  >
                    {o.order_no}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">{o.customer_name}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{o.order_date}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{o.lineCount}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(o.totals.subtotalExVat)}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                  {formatTHB(o.totals.netIncVat)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANTS[o.status]}>{t ? STATUS_LABELS[o.status]?.th : STATUS_LABELS[o.status]?.en}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
