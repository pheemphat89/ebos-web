import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listAllProducts } from "@/features/products/services/product.repository";
import { getStockLevels } from "@/features/inventory/services/inventory.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getLocale } from "@/lib/i18n/locale";

export default async function InventoryPage() {
  const { data } = await requireDashboardSession();
  const [products, stockLevels, locale] = await Promise.all([
    listAllProducts(data.companyId),
    getStockLevels(data.companyId),
    getLocale(),
  ]);
  const t = locale === "th";

  const activeProducts = products.filter((p) => p.status === "active");
  const lowStockCount = activeProducts.filter((p) => (stockLevels.get(p.id) ?? 0) <= 0).length;

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/inventory"
    >
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {t ? "คลังสินค้า & โกดัง" : "Inventory & warehouse"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t
            ? "สต็อกคงเหลือต่อสินค้า — จากการรับสินค้า การจัดส่ง และการปรับปรุงยอด"
            : "Stock on hand per product — from purchase receipts, sales fulfillment, and manual adjustments."}{" "}
          {lowStockCount > 0 &&
            (t
              ? `สินค้า ${lowStockCount} รายการมีสต็อกเป็นศูนย์หรือติดลบ`
              : `${lowStockCount} product${lowStockCount === 1 ? "" : "s"} at zero or negative stock.`)}
        </p>
      </div>

      {activeProducts.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีสินค้าที่ใช้งานอยู่ — เพิ่มสินค้าก่อน" : "No active products yet — add products first."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
              <TableHead>{t ? "หน่วย" : "Unit"}</TableHead>
              <TableHead className="text-right">{t ? "สต็อกคงเหลือ" : "Stock on hand"}</TableHead>
              <TableHead>{t ? "สถานะ" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeProducts.map((p) => {
              const stock = stockLevels.get(p.id) ?? 0;
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-[var(--font-mono)] text-xs">{p.sku}</TableCell>
                  <TableCell>
                    <Link
                      href={`/inventory/${p.id}` as never}
                      className="font-medium hover:text-[var(--color-warning)] hover:underline"
                    >
                      {p.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-ink-muted)]">{p.unit}</TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs font-semibold">
                    {stock}
                  </TableCell>
                  <TableCell>
                    <Badge variant={stock <= 0 ? "danger" : stock < 10 ? "warning" : "success"}>
                      {t
                        ? stock <= 0
                          ? "หมดสต็อก"
                          : stock < 10
                            ? "ใกล้หมด"
                            : "มีสต็อก"
                        : stock <= 0
                          ? "Out of stock"
                          : stock < 10
                            ? "Low"
                            : "In stock"}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
