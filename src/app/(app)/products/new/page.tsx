import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { ProductForm } from "@/features/products/components/product-form";

export default async function NewProductPage() {
  const { data } = await requireDashboardSession();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/products"
    >
      <Link href={"/products" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to products
      </Link>
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        New product
      </h1>
      <ProductForm />
    </AppShell>
  );
}
