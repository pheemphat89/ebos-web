import { getCustomerDirectory } from "@/features/crm/services/crm.service";
import { buildCsv } from "@/lib/csv";

/**
 * GET /execution/customers/export?search=&status=
 *
 * The same rows the page shows, filtered the same way, so the file can
 * never disagree with what was on screen when it was downloaded.
 */
const COLUMNS = [
  "name",
  "member_id",
  "phone",
  "tax_id",
  "address",
  "orders",
  "units",
  "revenue_exvat",
  "gross_profit",
  "first_order",
  "last_order",
  "typical_gap_days",
  "days_since_last_order",
  "status",
] as const;

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const search = params.get("search")?.trim().toLowerCase() ?? "";
  const status = params.get("status") ?? undefined;

  const directory = await getCustomerDirectory();

  if (directory.readiness !== "ok") {
    return new Response(`Cannot export: ${directory.message ?? directory.readiness}`, { status: 409 });
  }

  const filtered = directory.rows.filter((c) => {
    if (status && status !== "all" && c.status !== status) return false;
    if (search) {
      const haystack = [c.name, c.phone, c.memberId].filter(Boolean).join(" ").toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const rows = filtered.map((c) => [
    c.name,
    c.memberId ?? "",
    c.phone ?? "",
    c.taxId ?? "",
    c.addressLine ?? "",
    c.orders,
    c.units,
    c.revenueExVat,
    c.grossProfit,
    c.firstOrder ?? "",
    c.lastOrder ?? "",
    c.typicalGapDays ?? "",
    c.daysSinceLastOrder ?? "",
    c.status,
  ]);

  const csv = buildCsv([...COLUMNS], rows);
  const suffix = status && status !== "all" ? `-${status}` : "";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-customers${suffix}.csv"`,
    },
  });
}
