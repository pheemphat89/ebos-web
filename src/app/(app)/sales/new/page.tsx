import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listAllProducts } from "@/features/products/services/product.repository";
import { SalesOrderForm } from "@/features/sales/components/sales-order-form";

export default async function NewSalesOrderPage() {
  const { data } = await requireDashboardSession();
  const products = await listAllProducts(data.companyId);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/sales"
    >
      <Link href={"/sales" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to sales
      </Link>
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        New sales order
      </h1>

      {products.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-sm text-[var(--color-ink-muted)]">
          You need at least one{" "}
          <Link href={"/products/new" as never} className="font-semibold text-[var(--color-warning)] hover:underline">
            product
          </Link>{" "}
          before creating a sales order.
        </p>
      ) : (
        <SalesOrderForm products={products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, selling_price: p.selling_price }))} />
      )}
    </AppShell>
  );
}
