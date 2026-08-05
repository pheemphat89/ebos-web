import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { ProductForm } from "@/features/catalog/components/ProductForm";
import { ProductTable } from "@/features/catalog/components/ProductTable";
import { ProductBulkPanel } from "@/features/catalog/components/ProductBulkPanel";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

export default async function CreateProductPage() {
  const [lang, role, products] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getProducts(),
  ]);
  const th = lang === "th";
  const blocked = readinessReason(products.readiness, lang);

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
        categories={products.lookups.categories}
        disabled={products.readiness !== "ok"}
        disabledReason={blocked}
      />

      <ProductTable rows={products.rows} lang={lang} />
    </AppShell>
  );
}
