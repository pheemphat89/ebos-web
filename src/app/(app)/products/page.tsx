import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import {
  listProducts,
  getAverageCosts,
  PRODUCTS_PAGE_SIZE,
} from "@/features/products/services/product.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { formatTHB } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

interface ProductsPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { q, page: pageRaw } = await searchParams;
  const page = Math.max(1, Number(pageRaw) || 1);
  const { data } = await requireDashboardSession();
  const [{ products, total }, avgCosts, locale] = await Promise.all([
    listProducts(data.companyId, { search: q, page }),
    getAverageCosts(data.companyId),
    getLocale(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PRODUCTS_PAGE_SIZE));
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/products"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "ฐานข้อมูลสินค้า" : "Product Master"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t
              ? `สินค้า ${total} รายการ — แคตตาล็อกหลักที่โมดูลอื่นอ้างอิงข้อมูล`
              : `${total} product${total === 1 ? "" : "s"} — the central catalog every other module reads from.`}
          </p>
        </div>
        <div className="flex gap-2">
          {/* Plain <a>: this is a file download from a route handler, not a page navigation. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/products/export" className={buttonVariants({ variant: "outline" })}>
            {t ? "ส่งออก CSV" : "Export CSV"}
          </a>
          <Link href={"/products/import" as never} className={buttonVariants({ variant: "outline" })}>
            {t ? "นำเข้า CSV" : "Import CSV"}
          </Link>
          <Link href={"/products/new" as never} className={buttonVariants({ variant: "brand" })}>
            {t ? "+ สินค้าใหม่" : "+ New product"}
          </Link>
        </div>
      </div>

      <form method="get" action="/products" className="mb-4 flex max-w-sm gap-2">
        <Input name="q" defaultValue={q ?? ""} placeholder={t ? "ค้นหาชื่อ, SKU หรือบาร์โค้ด…" : "Search name, SKU or barcode…"} />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          {t ? "ค้นหา" : "Search"}
        </button>
      </form>

      {products.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {q
            ? t
              ? `ไม่พบสินค้าที่ตรงกับ “${q}”`
              : `No products match "${q}".`
            : t
              ? "ยังไม่มีสินค้า — สร้างสินค้าใหม่ หรือนำเข้าจาก CSV"
              : "No products yet — create one, or import a CSV."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>{t ? "บาร์โค้ด" : "Barcode"}</TableHead>
              <TableHead>{t ? "ชื่อรุ่น" : "Model name"}</TableHead>
              <TableHead>{t ? "หมวดหมู่" : "Category"}</TableHead>
              <TableHead>{t ? "หน่วย" : "Unit"}</TableHead>
              <TableHead>{t ? "รูปแบบสต็อก" : "Inv. model"}</TableHead>
              <TableHead
                className="text-right"
                title={
                  t
                    ? "ต้นทุนรวมเฉลี่ยจากรายการต้นทุน (จะอ้างอิงค่าเฉลี่ยจาก PO เมื่อมีระบบจัดซื้อ)"
                    : "Average landed cost across cost entries (will follow PO average once Purchasing exists)"
                }
              >
                {t ? "ต้นทุนสินค้า (เฉลี่ย)" : "Product cost (avg)"}
              </TableHead>
              <TableHead className="text-right">{t ? "ราคาขาย" : "Selling price"}</TableHead>
              <TableHead>{t ? "สถานะ" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-[var(--font-mono)] text-xs">{p.sku}</TableCell>
                <TableCell className="font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                  {p.barcode ?? "—"}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/products/${p.id}` as never}
                    className="font-medium hover:text-[var(--color-warning)] hover:underline"
                  >
                    {p.name}
                  </Link>
                </TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{p.category ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{p.unit}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{p.inventory_model}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">
                  {formatTHB(avgCosts.get(p.id) ?? null)}
                </TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">
                  {formatTHB(p.selling_price)}
                </TableCell>
                <TableCell>
                  <Badge variant={p.status === "active" ? "success" : "neutral"}>
                    {t ? (p.status === "active" ? "ใช้งาน" : "เก็บถาวร") : p.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-[var(--color-ink-muted)]">
          <span>
            {t ? `หน้า ${page} จาก ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/products?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}` as never}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {t ? "← ก่อนหน้า" : "← Previous"}
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/products?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}` as never}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {t ? "ถัดไป →" : "Next →"}
              </Link>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
