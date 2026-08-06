import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { CustomerFilters } from "@/features/crm/components/CustomerFilters";
import { CustomerTable } from "@/features/crm/components/CustomerTable";
import { getCustomerDirectory } from "@/features/crm/services/crm.service";
import { formatNumber } from "@/lib/format";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";
import type { CustomerStatus } from "@/features/analysis/types/analysis-behaviour";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" ? single : undefined;
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  const filter = {
    search: one(params, "search"),
    status: one(params, "status"),
  };

  const [lang, role, directory] = await Promise.all([getLang(), requireGroup("execution"), getCustomerDirectory()]);

  const th = lang === "th";

  const needle = filter.search?.trim().toLowerCase() ?? "";
  const rows = directory.rows.filter((c) => {
    if (filter.status && filter.status !== "all" && c.status !== (filter.status as CustomerStatus)) return false;
    if (needle) {
      const haystack = [c.name, c.phone, c.memberId].filter(Boolean).join(" ").toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  const counts = {
    total: directory.rows.length,
    new: directory.rows.filter((c) => c.status === "new").length,
    active: directory.rows.filter((c) => c.status === "active").length,
    lapsed: directory.rows.filter((c) => c.status === "lapsed").length,
  };

  return (
    <AppShell
      title={tr("customers", lang)}
      subtitle={
        th
          ? "รายชื่อทุกคนที่เคยซื้อ พร้อมยอดสะสมและจังหวะการซื้อของแต่ละคน"
          : "Everyone who has ever bought something, with their lifetime totals and buying rhythm"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={directory.readiness} message={directory.message} lang={lang} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(
          [
            [th ? "ลูกค้าทั้งหมด" : "Total customers", counts.total, "var(--foreground)"],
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

      <CustomerFilters filter={filter} lang={lang} />

      <CustomerTable rows={rows} lang={lang} />

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "รายชื่อนี้สร้างจากประวัติการขายจริง ไม่ใช่จากทะเบียนสมาชิกเพียงอย่างเดียว — ลูกค้าที่ไม่เคยให้รหัสสมาชิกก็ยังนับรวมอยู่ที่นี่ ระบุตัวตนจากเบอร์โทรหรือชื่อแทน · ยอดและสถานะใช้สูตรเดียวกับหน้าการวิเคราะห์ทุกประการ"
          : "Built from real sales history, not the member registry alone — a customer who never gave a member ID still appears here, identified by phone or name instead. Every total and status uses the exact same rule as the Analysis screen."}
      </p>
    </AppShell>
  );
}
