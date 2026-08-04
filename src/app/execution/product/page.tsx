import { AppShell } from "@/components/layouts/AppShell";
import { ProductForm } from "@/features/product/components/ProductForm";
import { ProductBulkPanel } from "@/features/product/components/ProductBulkPanel";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

/**
 * Categories offered in the export filter.
 *
 * Hardcoded for now and marked as such: with no products table there is
 * nothing to derive them from. Once the table exists this becomes a
 * `select distinct category` and the constant goes away.
 */
const SAMPLE_CATEGORIES = ["Beverage", "Bakery", "Packaging", "Merchandise"] as const;

export default async function CreateProductPage() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("execution")]);
  const th = lang === "th";

  return (
    <AppShell
      title={tr("createProduct", lang)}
      subtitle={th ? "สร้างทีละรายการ หรือนำเข้าเป็นชุด" : "Create one at a time, or import in bulk"}
      lang={lang}
      role={role}
    >
      <ProductForm lang={lang} />
      <ProductBulkPanel lang={lang} categories={SAMPLE_CATEGORIES} />
    </AppShell>
  );
}
