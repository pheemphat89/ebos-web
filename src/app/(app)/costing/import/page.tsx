import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { CsvImportPanel } from "@/components/csv-import-panel";
import { importCostEntriesAction } from "@/features/costing/actions/costing.actions";

export default async function ImportCostEntriesPage() {
  const { data } = await requireDashboardSession();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/costing"
    >
      <Link href={"/costing" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to costing
      </Link>
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        Import cost entries
      </h1>
      <CsvImportPanel
        title="Import cost entries from CSV"
        description="Each row becomes a new cost snapshot for the product with that SKU; the supplier column matches by name and can be left blank."
        columns={[
          { key: "sku", label: "SKU", required: true },
          { key: "purchase_cost", label: "Purchase", required: true },
          { key: "freight_cost", label: "Freight" },
          { key: "duty_cost", label: "Duty" },
          { key: "handling_cost", label: "Handling" },
          { key: "overhead_cost", label: "Overhead" },
          { key: "supplier", label: "Supplier" },
        ]}
        action={importCostEntriesAction}
        templateHref="/costing/import/template"
      />
    </AppShell>
  );
}
