import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { PurchaseFilters } from "@/features/purchasing/components/PurchaseFilters";
import { PurchaseOrderForm } from "@/features/purchasing/components/PurchaseOrderForm";
import { PurchaseOrderTable } from "@/features/purchasing/components/PurchaseOrderTable";
import { getPurchaseOrders } from "@/features/purchasing/services/purchasing.service";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" && single !== "all" ? single : undefined;
}

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  const filter = {
    from: one(params, "from"),
    to: one(params, "to"),
    supplier: one(params, "supplier"),
    product: one(params, "product"),
    poStatus: one(params, "poStatus"),
    receiveStatus: one(params, "receiveStatus"),
    search: one(params, "search"),
  };

  const [lang, role, orders] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getPurchaseOrders(filter),
  ]);

  const th = lang === "th";
  const blocked = orders.readiness !== "ok";
  const reason = readinessReason(orders.readiness, lang);

  // The export carries the same query as the page, so the download is
  // always exactly what is on screen.
  const query = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();

  return (
    <AppShell
      title={tr("poEntry", lang)}
      subtitle={
        th
          ? "สั่งซื้อ รับของ บันทึกส่วนขาด-เกิน และคืนสินค้า"
          : "Raise orders, receive goods, settle variances and send things back"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={orders.readiness} message={orders.message} lang={lang} />

      <PurchaseFilters
        filter={filter}
        suppliers={orders.suppliers}
        products={orders.products}
        lang={lang}
        exportHref={`/execution/purchase-order/export${query ? `?${query}` : ""}`}
      />

      <PurchaseOrderTable
        orders={orders.rows}
        suppliers={orders.suppliers}
        products={orders.products}
        totalExVat={orders.totalExVat}
        openCount={orders.openCount}
        varianceCount={orders.varianceCount}
        lang={lang}
        disabled={blocked}
        disabledReason={reason}
        extrasReady={orders.extrasReady}
        extrasReason={
          orders.extrasMessage
            ? th
              ? "ยังไม่มีตารางคืนสินค้าและความคิดเห็น — รัน schema-05-purchasing.sql ก่อน"
              : "The returns and comments tables do not exist yet — run schema-05-purchasing.sql first."
            : undefined
        }
      />

      <details
        className="rounded-xl border"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <summary className="cursor-pointer px-4 sm:px-5 py-3.5 font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "+ สร้างใบสั่งซื้อใหม่" : "+ New purchase order"}
        </summary>
        <div className="px-4 sm:px-5 pb-5 pt-1 border-t" style={{ borderColor: "var(--border)" }}>
          <p className="text-xs mb-4" style={{ color: "var(--muted-foreground)" }}>
            {th
              ? "ออกใบสั่งซื้อได้จากหน้านี้ หรือจากรายงาน PSI ซึ่งจะสร้างใบสถานะร่างตามสัปดาห์ที่วางแผนไว้และเชื่อมกลับไปยังแผนนั้น ทั้งสองทางมาอยู่ในตารางด้านบนเหมือนกัน"
              : "Orders can be raised here, or from the PSI report — which creates them as drafts dated to the week the goods are wanted and links them back to the plan behind them. Both land in the table above."}
          </p>
          <PurchaseOrderForm
            lang={lang}
            suppliers={orders.suppliers}
            products={orders.products}
            disabled={blocked}
            disabledReason={reason}
          />
        </div>
      </details>
    </AppShell>
  );
}
