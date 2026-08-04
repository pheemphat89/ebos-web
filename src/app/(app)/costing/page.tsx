import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getCostingViewModel } from "@/features/costing/services/costing.service";
import { listSuppliers } from "@/features/suppliers/services/supplier.repository";
import { CostEntryForm } from "@/features/costing/components/cost-entry-form";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { formatTHB, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getLocale } from "@/lib/i18n/locale";

export default async function CostingPage() {
  const { data } = await requireDashboardSession();
  const [costing, suppliers, locale] = await Promise.all([
    getCostingViewModel(data.companyId),
    listSuppliers(data.companyId),
    getLocale(),
  ]);
  const t = locale === "th";

  const costableProducts = [
    ...costing.uncostedProducts,
    ...costing.lines.map((l) => ({ id: l.productId, sku: l.sku, name: l.productName })),
  ];

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/costing"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "เครื่องคำนวณต้นทุน" : "Cost Engine"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t
              ? "ต้นทุนรวมและกำไรที่แท้จริงต่อ SKU — ต้นทุนซื้อ ค่าขนส่ง ภาษี ค่าดำเนินการ และค่าใช้จ่ายทางอ้อมในตัวเลขเดียว"
              : "Landed cost and true margin per SKU — purchase, freight, duty, handling and overhead in one number."}
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/costing/export" className={buttonVariants({ variant: "outline" })}>
            {t ? "ส่งออก CSV" : "Export CSV"}
          </a>
          <Link href={"/costing/import" as never} className={buttonVariants({ variant: "outline" })}>
            {t ? "นำเข้า CSV" : "Import CSV"}
          </Link>
        </div>
      </div>

      {costableProducts.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีสินค้า " : "No products yet. "}
          <Link href={"/products/new" as never} className="font-semibold text-[var(--color-warning)] hover:underline">
            {t ? "สร้างสินค้า" : "Create a product"}
          </Link>{" "}
          {t ? "ก่อน แล้วค่อยใส่ต้นทุนที่นี่" : "first, then cost it here."}
        </Card>
      ) : (
        <>
          <Card className="mb-8 p-5">
            <h2 className="mb-4 text-sm font-semibold text-[var(--color-ink)]">
              {t ? "เพิ่มรายการต้นทุน" : "Add a cost entry"}
            </h2>
            <CostEntryForm products={costableProducts} suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))} />
          </Card>

          {costing.uncostedProducts.length > 0 && (
            <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs text-[var(--color-warning)]">
              {t
                ? `สินค้า ${costing.uncostedProducts.length} รายการยังไม่มีต้นทุน: ${costing.uncostedProducts.map((p) => p.sku).join(", ")}`
                : `${costing.uncostedProducts.length} product${costing.uncostedProducts.length === 1 ? " has" : "s have"} no cost entry yet: ${costing.uncostedProducts.map((p) => p.sku).join(", ")}`}
            </p>
          )}

          {costing.lines.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>{t ? "สินค้า" : "Product"}</TableHead>
                  <TableHead>{t ? "ซัพพลายเออร์" : "Supplier"}</TableHead>
                  <TableHead className="text-right">{t ? "ซื้อ" : "Purchase"}</TableHead>
                  <TableHead className="text-right">{t ? "ขนส่ง" : "Freight"}</TableHead>
                  <TableHead className="text-right">{t ? "ภาษี" : "Duty"}</TableHead>
                  <TableHead className="text-right">{t ? "ดำเนินการ" : "Handling"}</TableHead>
                  <TableHead className="text-right">{t ? "ค่าใช้จ่ายทางอ้อม" : "Overhead"}</TableHead>
                  <TableHead className="text-right">{t ? "ต้นทุนรวม" : "Landed cost"}</TableHead>
                  <TableHead className="text-right">{t ? "ราคา" : "Price"}</TableHead>
                  <TableHead className="text-right">{t ? "กำไร" : "Margin"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costing.lines.map((line) => (
                  <TableRow key={line.productId}>
                    <TableCell className="font-[var(--font-mono)] text-xs">{line.sku}</TableCell>
                    <TableCell className="font-medium">{line.productName}</TableCell>
                    <TableCell className="text-[var(--color-ink-muted)]">{line.supplierName ?? "—"}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.purchaseCost)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.freightCost)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.dutyCost)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.handlingCost)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.overheadCost)}</TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs font-semibold">
                      {formatTHB(line.landedCost)}
                    </TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.sellingPrice)}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-[var(--font-mono)] text-xs font-semibold",
                        line.marginPct !== null &&
                          (line.marginPct >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-danger)]")
                      )}
                    >
                      {formatPercent(line.marginPct)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}
    </AppShell>
  );
}
