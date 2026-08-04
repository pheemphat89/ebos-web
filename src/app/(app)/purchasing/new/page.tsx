import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listSuppliers } from "@/features/suppliers/services/supplier.repository";
import { listAllProducts } from "@/features/products/services/product.repository";
import { PurchaseOrderForm } from "@/features/purchasing/components/purchase-order-form";

export default async function NewPurchaseOrderPage() {
  const { data } = await requireDashboardSession();
  const [suppliers, products] = await Promise.all([
    listSuppliers(data.companyId),
    listAllProducts(data.companyId),
  ]);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/purchasing"
    >
      <Link href={"/purchasing" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to purchasing
      </Link>
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        New purchase order
      </h1>

      {suppliers.length === 0 || products.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-sm text-[var(--color-ink-muted)]">
          You need at least one{" "}
          {suppliers.length === 0 && (
            <Link href={"/suppliers/new" as never} className="font-semibold text-[var(--color-warning)] hover:underline">
              supplier
            </Link>
          )}
          {suppliers.length === 0 && products.length === 0 && " and "}
          {products.length === 0 && (
            <Link href={"/products/new" as never} className="font-semibold text-[var(--color-warning)] hover:underline">
              product
            </Link>
          )}{" "}
          before creating a purchase order.
        </p>
      ) : (
        <PurchaseOrderForm
          suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
          products={products.map((p) => ({ id: p.id, sku: p.sku, name: p.name }))}
        />
      )}
    </AppShell>
  );
}
