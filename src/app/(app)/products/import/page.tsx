import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { CsvImportPanel } from "@/components/csv-import-panel";
import { importProductsAction } from "@/features/products/actions/product.actions";

export default async function ImportProductsPage() {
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
        Import products
      </h1>
      <CsvImportPanel
        title="Import products from CSV"
        description="Re-importing an existing SKU updates it (its launch date is kept). Inventory model accepts FIFO, FEFO, LIFO or AVERAGE (default FIFO); dates are YYYY-MM-DD."
        columns={[
          { key: "sku", label: "SKU", required: true },
          { key: "barcode", label: "Barcode", required: true },
          { key: "name", label: "Model name", required: true },
          { key: "category", label: "Category" },
          { key: "division", label: "Division" },
          { key: "unit", label: "Unit", required: true },
          { key: "inventory_model", label: "Inv. model" },
          { key: "mfd", label: "MFD" },
          { key: "exp", label: "EXP" },
          { key: "selling_price", label: "Selling price", required: true },
        ]}
        action={importProductsAction}
        templateHref="/products/import/template"
      />
    </AppShell>
  );
}
