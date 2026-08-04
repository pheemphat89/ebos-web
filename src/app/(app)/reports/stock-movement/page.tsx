import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listAllMovements } from "@/features/inventory/services/inventory.repository";
import { listAllProducts } from "@/features/products/services/product.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getLocale } from "@/lib/i18n/locale";

const MOVEMENT_LABELS = {
  purchase: { en: "Purchase receipt", th: "รับสินค้าจากการจัดซื้อ" },
  sale: { en: "Sale fulfillment", th: "จัดส่งจากการขาย" },
  adjustment: { en: "Adjustment", th: "ปรับปรุงยอด" },
} as const;
const MOVEMENT_VARIANTS = { purchase: "success", sale: "warning", adjustment: "neutral" } as const;

export default async function StockMovementPage() {
  const { data } = await requireDashboardSession();
  const [movements, products, locale] = await Promise.all([
    listAllMovements(data.companyId),
    listAllProducts(data.companyId),
    getLocale(),
  ]);
  const t = locale === "th";
  const productById = new Map(products.map((p) => [p.id, p]));

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/reports/stock-movement"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "ความเคลื่อนไหวสต็อก" : "Stock Movement"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t ? "ความเคลื่อนไหวล่าสุด 200 รายการ ทุกสินค้า" : "Most recent 200 movements, across every product."}
        </p>
      </div>

      {movements.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีความเคลื่อนไหวสต็อก" : "No stock movements yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "วันที่" : "Date"}</TableHead>
              <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
              <TableHead>{t ? "ประเภท" : "Type"}</TableHead>
              <TableHead className="text-right">{t ? "จำนวน" : "Quantity"}</TableHead>
              <TableHead>{t ? "อ้างอิง" : "Reference"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-[var(--color-ink-muted)]">{m.created_at.slice(0, 10)}</TableCell>
                <TableCell className="font-medium">{productById.get(m.product_id)?.name ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={MOVEMENT_VARIANTS[m.movement_type]}>
                    {t ? MOVEMENT_LABELS[m.movement_type].th : MOVEMENT_LABELS[m.movement_type].en}
                  </Badge>
                </TableCell>
                <TableCell
                  className={`text-right font-[var(--font-mono)] text-xs font-semibold ${
                    m.quantity_delta >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"
                  }`}
                >
                  {m.quantity_delta > 0 ? "+" : ""}
                  {m.quantity_delta}
                </TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{m.reference ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
