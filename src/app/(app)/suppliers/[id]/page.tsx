import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getSupplier } from "@/features/suppliers/services/supplier.repository";
import { SupplierForm } from "@/features/suppliers/components/supplier-form";
import { DeleteSupplierButton } from "@/features/suppliers/components/delete-supplier-button";

export default async function EditSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await requireDashboardSession();
  const supplier = await getSupplier(data.companyId, id);
  if (!supplier) notFound();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/suppliers"
    >
      <Link href={"/suppliers" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to suppliers
      </Link>

      <div className="mb-6 mt-3 flex items-center justify-between">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
          {supplier.name}
        </h1>
        <DeleteSupplierButton supplierId={supplier.id} supplierName={supplier.name} />
      </div>

      <SupplierForm supplier={supplier} />
    </AppShell>
  );
}
