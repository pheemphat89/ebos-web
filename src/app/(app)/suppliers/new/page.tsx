import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { SupplierForm } from "@/features/suppliers/components/supplier-form";

export default async function NewSupplierPage() {
  const { data } = await requireDashboardSession();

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
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        New supplier
      </h1>
      <SupplierForm />
    </AppShell>
  );
}
