import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import DataSetupTabs from "@/components/data-setup/DataSetupTabs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";
import { getProducts, getLookups } from "@/features/catalog/services/catalog.service";
import { fetchAll, worst } from "@/database/services/query";
import type { SupplierRow } from "@/database/types/database.types";

export default async function Page() {
  const [lang, role] = await Promise.all([getLang(), requireGroup("configuration")]);

  const [products, lookups, suppliers] = await Promise.all([
    getProducts(),
    getLookups(),
    fetchAll<SupplierRow>("suppliers"),
  ]);

  // An empty table here has three very different causes — no schema, no
  // session, or genuinely no records. Without this the screen says
  // "ไม่มีข้อมูล" to all three.
  const state = worst(products, lookups, suppliers);

  return (
    <AppShell title={tr("dataSetup", lang)} lang={lang} role={role}>
      <DataNotice readiness={state.readiness} message={state.message} lang={lang} />
      <DataSetupTabs
        lang={lang}
        products={products.rows}
        suppliers={suppliers.rows}
        categories={lookups.categories}
        units={lookups.units}
      />
    </AppShell>
  );
}
