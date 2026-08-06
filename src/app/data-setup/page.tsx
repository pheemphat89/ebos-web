import { AppShell } from "@/components/layouts/AppShell";
import DataSetupTabs from "@/components/data-setup/DataSetupTabs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";
import { getProducts, getLookups } from "@/features/catalog/services/catalog.service";
import { fetchAll } from "@/database/services/query";
import type { SupplierRow } from "@/database/types/database.types";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("configuration")]);

  const [{ rows: products }, lookups, suppliers] = await Promise.all([
    getProducts(),
    getLookups(),
    fetchAll<SupplierRow>("suppliers"),
  ]);

  return (
    <AppShell title={tr("dataSetup", lang)} lang={lang} role={role}>
      <DataSetupTabs
        lang={lang}
        products={products}
        suppliers={suppliers.rows}
        categories={lookups.categories}
        units={lookups.units}
      />
    </AppShell>
  );
}
