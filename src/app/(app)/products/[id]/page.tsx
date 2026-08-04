import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getProduct } from "@/features/products/services/product.repository";
import { ProductForm } from "@/features/products/components/product-form";
import { DeleteProductButton } from "@/features/products/components/delete-product-button";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await requireDashboardSession();
  const product = await getProduct(data.companyId, id);
  if (!product) notFound();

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

      <div className="mb-6 mt-3 flex items-center justify-between">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {product.name}
        </h1>
        <DeleteProductButton productId={product.id} productName={product.name} />
      </div>

      <ProductForm product={product} />
    </AppShell>
  );
}
