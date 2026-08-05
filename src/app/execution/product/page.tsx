import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { ProductForm } from "@/features/catalog/components/ProductForm";
import { ProductTable } from "@/features/catalog/components/ProductTable";
import { ProductBulkPanel } from "@/features/catalog/components/ProductBulkPanel";
import { ProductFilters } from "@/features/catalog/components/ProductFilters";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" ? single : undefined;
}

export default async function CreateProductPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;

  const filter = {
    category: one(params, "category"),
    division: one(params, "division"),
    search: one(params, "search"),
  };

  const [lang, role, products] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getProducts(),
  ]);
  const th = lang === "th";
  const blocked = readinessReason(products.readiness, lang);

  const query = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();

  const filteredRows = products.rows.filter((p) => {
    if (filter.category && p.category_code !== filter.category) return false;
    if (filter.division && p.division_code !== filter.division) return false;
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      if (!p.sku.toLowerCase().includes(searchLower) && !p.product_name.toLowerCase().includes(searchLower)) {
        return false;
      }
    }
    return true;
  });

  return (
    <AppShell
      title={tr("createProduct", lang)}
      subtitle={th ? "สร้างทีละรายการ หรือนำเข้าเป็นชุด" : "Create one at a time, or import in bulk"}
      lang={lang}
      role={role}
    >
      <DataNotice readiness={products.readiness} message={products.message} lang={lang} />

      <ProductForm
        lang={lang}
        categories={products.lookups.categories}
        divisions={products.lookups.divisions}
        units={products.lookups.units}
        suppliers={products.lookups.suppliers}
        branches={products.lookups.branches}
        disabled={products.readiness !== "ok"}
        disabledReason={blocked}
      />

      <ProductBulkPanel
        lang={lang}
        disabled={products.readiness !== "ok"}
        disabledReason={blocked}
      />

      <ProductFilters
        filter={filter}
        lang={lang}
        categories={products.lookups.categories}
        divisions={products.lookups.divisions}
        exportHref={`/execution/product/export${query ? `?${query}` : ""}`}
      />

      <ProductTable rows={filteredRows} lang={lang} />
    </AppShell>
  );
}
