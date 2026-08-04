import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { CsvImportPanel } from "@/components/csv-import-panel";
import { importSuppliersAction } from "@/features/suppliers/actions/supplier.actions";

export default async function ImportSuppliersPage() {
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
        Import suppliers
      </h1>
      <CsvImportPanel
        title="Import suppliers from CSV"
        description="A row whose code (or name) matches an existing supplier updates it instead of duplicating. register_date is YYYY-MM-DD and defaults to today when blank."
        columns={[
          { key: "code", label: "Code", required: true },
          { key: "name", label: "Name", required: true },
          { key: "contact_name", label: "Contact" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "register_date", label: "Registered" },
        ]}
        action={importSuppliersAction}
        templateHref="/suppliers/import/template"
      />
    </AppShell>
  );
}
