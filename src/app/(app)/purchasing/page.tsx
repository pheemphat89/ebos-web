import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listPurchaseOrders } from "@/features/purchasing/services/purchasing.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatTHB } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

const STATUS_VARIANTS = { draft: "neutral", ordered: "warning", received: "success", cancelled: "danger" } as const;
const STATUS_LABELS: Record<string, { en: string; th: string }> = {
  draft: { en: "draft", th: "ฉบับร่าง" },
  ordered: { en: "ordered", th: "สั่งซื้อแล้ว" },
  received: { en: "received", th: "รับสินค้าแล้ว" },
  cancelled: { en: "cancelled", th: "ยกเลิก" },
};

export default async function PurchasingPage() {
  const { data } = await requireDashboardSession();
  const [orders, locale] = await Promise.all([listPurchaseOrders(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/purchasing"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "จัดซื้อ" : "Purchasing"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t
              ? `ใบสั่งซื้อ ${orders.length} รายการ การรับสินค้าจะเพิ่มสต็อกและบันทึกต้นทุนให้อัตโนมัติ`
              : `${orders.length} purchase order${orders.length === 1 ? "" : "s"}. Receiving a PO adds stock and records cost.`}
          </p>
        </div>
        <Link href={"/purchasing/new" as never} className={buttonVariants({ variant: "brand" })}>
          {t ? "+ ใบสั่งซื้อใหม่" : "+ New purchase order"}
        </Link>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีใบสั่งซื้อ" : "No purchase orders yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "เลขที่ PO" : "PO #"}</TableHead>
              <TableHead>{t ? "ซัพพลายเออร์" : "Supplier"}</TableHead>
              <TableHead>{t ? "วันที่" : "Date"}</TableHead>
              <TableHead>{t ? "รายการ" : "Lines"}</TableHead>
              <TableHead className="text-right">{t ? "ต้นทุนรวม" : "Total cost"}</TableHead>
              <TableHead>{t ? "สถานะ" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>
                  <Link
                    href={`/purchasing/${o.id}` as never}
                    className="font-[var(--font-mono)] text-xs font-medium hover:text-[var(--color-warning)] hover:underline"
                  >
                    {o.po_no}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">{o.supplierName}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{o.order_date}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{o.lineCount}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(o.totalCost)}</TableCell>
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
