import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { SalesOrderForm } from "@/features/sales/components/SalesOrderForm";
import { SalesOrderTable } from "@/features/sales/components/SalesOrderTable";
import { SalesFilters } from "@/features/sales/components/SalesFilters";
import { SalesBulkPanel } from "@/features/sales/components/SalesBulkPanel";
import { getSalesFormData, getSalesOrders } from "@/features/sales/services/sales.service";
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

const ITEMS_PER_PAGE = 20;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;

  const filter = {
    from: one(params, "from"),
    to: one(params, "to"),
    status: one(params, "status"),
    channel: one(params, "channel"),
    search: one(params, "search"),
  };

  const rawPage = one(params, "page");
  const page = rawPage ? Math.max(1, Number(rawPage)) : 1;

  const [lang, role, orders, formData] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getSalesOrders(filter),
    getSalesFormData(),
  ]);

  const th = lang === "th";

  // The export carries the same query as the page, so the download is
  // always exactly what is on screen.
  const query = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();

  // Pagination
  const start = (page - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const paginatedRows = orders.rows.slice(start, end);
  const hasNextPage = end < orders.rows.length;
  const hasPrevPage = page > 1;

  const filterParams = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  );
  const nextPageUrl = new URLSearchParams(filterParams);
  nextPageUrl.set("page", String(page + 1));
  const prevPageUrl = new URLSearchParams(filterParams);
  if (page > 2) prevPageUrl.set("page", String(page - 1));

  return (
    <AppShell
      title={tr("salesEntry", lang)}
      subtitle={th ? "บันทึกการขาย นำเข้า และดาวน์โหลด" : "Record, import and download sales"}
      lang={lang}
      role={role}
    >
      <DataNotice readiness={orders.readiness} message={orders.message} lang={lang} />

      <SalesOrderForm
        lang={lang}
        products={formData.products}
        customers={formData.customers}
        branches={formData.branches}
        disabled={formData.readiness !== "ok"}
        disabledReason={readinessReason(formData.readiness, lang)}
      />

      <SalesBulkPanel
        lang={lang}
        disabled={orders.readiness !== "ok"}
        disabledReason={readinessReason(orders.readiness, lang)}
      />

      <SalesFilters
        filter={filter}
        lang={lang}
        exportHref={`/execution/sales/export${query ? `?${query}` : ""}`}
      />

      <div>
        <SalesOrderTable
          orders={paginatedRows}
          totalIncVat={orders.totalIncVat}
          unitCount={orders.unitCount}
          revenueOrderCount={orders.revenueOrderCount}
          lang={lang}
        />

        {(hasNextPage || hasPrevPage) && (
          <div className="flex items-center justify-between gap-3 mt-3 text-xs" style={{ color: "var(--muted-foreground)" }}>
            <span>
              {th ? `รายการ ${start + 1}–${end} จาก ${orders.rows.length}` : `Items ${start + 1}–${end} of ${orders.rows.length}`}
            </span>
            <div className="flex gap-2">
              {hasPrevPage && (
                <a
                  href={`/execution/sales?${prevPageUrl}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
                >
                  {th ? "← ก่อนหน้า" : "← Previous"}
                </a>
              )}
              {hasNextPage && (
                <a
                  href={`/execution/sales?${nextPageUrl}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
                >
                  {th ? "ถัดไป →" : "Next →"}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
