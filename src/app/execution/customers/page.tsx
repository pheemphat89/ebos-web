import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { getLookups } from "@/features/catalog/services/catalog.service";
import { CustomerFilters } from "@/features/crm/components/CustomerFilters";
import { CustomerForm } from "@/features/crm/components/CustomerForm";
import { CustomerTable } from "@/features/crm/components/CustomerTable";
import { getCustomerDirectory } from "@/features/crm/services/crm.service";
import type { CustomerLifecycle } from "@/features/crm/services/crm.service";
import { formatNumber } from "@/lib/format";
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

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  const filter = {
    search: one(params, "search"),
    status: one(params, "status"),
  };

  const rawPage = one(params, "page");
  const page = rawPage ? Math.max(1, Number(rawPage)) : 1;

  const [lang, role, directory, lookups] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getCustomerDirectory(),
    getLookups(),
  ]);

  const th = lang === "th";
  const blocked = directory.readiness !== "ok";
  const reason = readinessReason(directory.readiness, lang);

  const needle = filter.search?.trim().toLowerCase() ?? "";
  const filtered = directory.rows.filter((c) => {
    if (filter.status && filter.status !== "all" && c.status !== (filter.status as CustomerLifecycle)) return false;
    if (needle) {
      const haystack = [c.name, c.phone, c.memberId].filter(Boolean).join(" ").toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  // Pagination
  const start = (page - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const paginatedRows = filtered.slice(start, end);
  const hasNextPage = end < filtered.length;
  const hasPrevPage = page > 1;

  const filterParams = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  );
  const nextPageUrl = new URLSearchParams(filterParams);
  nextPageUrl.set("page", String(page + 1));
  const prevPageUrl = new URLSearchParams(filterParams);
  if (page > 2) prevPageUrl.set("page", String(page - 1));

  const exportQuery = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();

  const counts = {
    total: directory.rows.length,
    noOrders: directory.rows.filter((c) => c.status === "no_orders").length,
    new: directory.rows.filter((c) => c.status === "new").length,
    active: directory.rows.filter((c) => c.status === "active").length,
    lapsed: directory.rows.filter((c) => c.status === "lapsed").length,
  };

  return (
    <AppShell
      title={tr("customers", lang)}
      subtitle={
        th
          ? "รายชื่อทุกคนที่เคยซื้อหรือเคยลงทะเบียนไว้ พร้อมยอดสะสมและจังหวะการซื้อของแต่ละคน"
          : "Everyone who has ever bought something or been registered, with their lifetime totals and buying rhythm"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={directory.readiness} message={directory.message} lang={lang} />

      <CustomerForm lang={lang} branches={lookups.branches} disabled={blocked} disabledReason={reason} />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {(
          [
            [th ? "ลูกค้าทั้งหมด" : "Total customers", counts.total, "var(--foreground)"],
            [th ? "ยังไม่ซื้อ" : "Not purchased", counts.noOrders, "var(--muted-foreground)"],
            [th ? "ลูกค้าใหม่" : "New", counts.new, "#2563eb"],
            [th ? "ลูกค้าประจำ" : "Active", counts.active, "#15803d"],
            [th ? "หายไปนาน" : "Lapsed", counts.lapsed, "#b45309"],
          ] as const
        ).map(([label, value, color]) => (
          <div
            key={label}
            className="rounded-xl border px-4 py-3"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="font-mono text-lg font-semibold" style={{ color }}>
              {formatNumber(value)}
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
              {label}
            </div>
          </div>
        ))}
      </div>

      <CustomerFilters
        filter={filter}
        lang={lang}
        exportHref={`/execution/customers/export${exportQuery ? `?${exportQuery}` : ""}`}
      />

      <div>
        <CustomerTable rows={paginatedRows} lang={lang} totalCount={filtered.length} />

        {(hasNextPage || hasPrevPage) && (
          <div className="flex items-center justify-between gap-3 mt-3 text-xs" style={{ color: "var(--muted-foreground)" }}>
            <span>
              {th
                ? `รายการ ${start + 1}–${Math.min(end, filtered.length)} จาก ${filtered.length}`
                : `Items ${start + 1}–${Math.min(end, filtered.length)} of ${filtered.length}`}
            </span>
            <div className="flex gap-2">
              {hasPrevPage && (
                <a
                  href={`/execution/customers?${prevPageUrl}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
                >
                  {th ? "← ก่อนหน้า" : "← Previous"}
                </a>
              )}
              {hasNextPage && (
                <a
                  href={`/execution/customers?${nextPageUrl}`}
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

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "รายชื่อนี้สร้างจากประวัติการขายจริง บวกกับลูกค้าที่ลงทะเบียนไว้ล่วงหน้า — ลูกค้าที่ไม่เคยให้รหัสสมาชิกก็ยังนับรวมอยู่ที่นี่ ระบุตัวตนจากเบอร์โทรหรือชื่อแทน · ยอดและสถานะใช้สูตรเดียวกับหน้าการวิเคราะห์ทุกประการ"
          : "Built from real sales history, plus anyone registered ahead of time — a customer who never gave a member ID still appears here, identified by phone or name instead. Every total and status uses the exact same rule as the Analysis screen."}
      </p>
    </AppShell>
  );
}
