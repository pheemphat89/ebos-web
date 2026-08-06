import Link from "next/link";
import { formatNumber, formatTHB } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { CustomerSummary } from "../services/crm.service";
import { CustomerStatusBadge } from "./CustomerStatusBadge";

/**
 * The directory, read back.
 *
 * Sorted by lifetime revenue by default — same convention as the "biggest
 * customers" table on Analysis, so a name that ranks highly there is easy
 * to find here too.
 */
export function CustomerTable({
  rows,
  lang,
  totalCount,
}: {
  rows: CustomerSummary[];
  lang: Lang;
  /** The filtered total, not just what fits on this page. Defaults to rows.length when there is no pagination to account for. */
  totalCount?: number;
}) {
  const th = lang === "th";

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
    >
      <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
          {th ? "ลูกค้าทั้งหมด" : "Customer directory"}
        </h3>
        <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {formatNumber(totalCount ?? rows.length)} {th ? "ราย" : "customers"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              {[
                th ? "ลูกค้า" : "Customer",
                th ? "ออเดอร์" : "Orders",
                th ? "รายได้สะสม" : "Lifetime revenue",
                th ? "กำไรสะสม" : "Lifetime profit",
                th ? "ซื้อล่าสุด" : "Last order",
                th ? "สถานะ" : "Status",
                "",
              ].map((h, i) => (
                <th
                  key={h + i}
                  className={`px-3 py-2.5 text-xs font-semibold ${i >= 1 && i <= 3 ? "text-right" : "text-left"}`}
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-sm" style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ยังไม่มีลูกค้า" : "No customers yet"}
                </td>
              </tr>
            )}
            {rows.map((c) => (
              <tr key={c.key} className="border-t" style={{ borderColor: "var(--border)" }}>
                <td className="px-3 py-2.5 text-xs" style={{ color: "var(--foreground)" }}>
                  <div className="font-medium">{c.name}</div>
                  <div style={{ color: "var(--muted-foreground)" }}>
                    {c.memberId ?? (th ? "ลูกค้าทั่วไป" : "Walk-in")}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--foreground)" }}>
                  {formatNumber(c.orders)}
                </td>
                <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--foreground)" }}>
                  {formatTHB(c.revenueExVat)}
                </td>
                <td className="px-3 py-2.5 text-xs font-mono text-right" style={{ color: "var(--muted-foreground)" }}>
                  {formatTHB(c.grossProfit)}
                </td>
                <td className="px-3 py-2.5 text-xs" style={{ color: "var(--muted-foreground)" }}>
                  {c.lastOrder === null || c.daysSinceLastOrder === null ? (
                    <div>{th ? "ยังไม่เคยซื้อ" : "Never ordered"}</div>
                  ) : (
                    <>
                      <div className="font-mono">{c.lastOrder}</div>
                      <div>
                        {th
                          ? `${formatNumber(c.daysSinceLastOrder)} วันก่อน`
                          : `${formatNumber(c.daysSinceLastOrder)}d ago`}
                      </div>
                    </>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <CustomerStatusBadge status={c.status} lang={lang} />
                </td>
                <td className="px-3 py-2.5 text-right">
                  <Link
                    href={`/execution/customers/${encodeURIComponent(c.key)}`}
                    className="text-xs font-medium whitespace-nowrap"
                    style={{ color: "var(--primary)" }}
                  >
                    {th ? "ดูรายละเอียด →" : "View →"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
