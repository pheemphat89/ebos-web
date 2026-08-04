import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { listSuppliers } from "@/features/suppliers/services/supplier.repository";
import { buildCsv } from "@/lib/csv";
import { formatDurationSince } from "@/lib/format";

/** GET /suppliers/export — column names match the import format. */
export async function GET(): Promise<Response> {
  const { companyId } = await requireCompanySession();
  const suppliers = await listSuppliers(companyId);

  const csv = buildCsv(
    ["code", "name", "contact_name", "email", "phone", "register_date", "duration", "status"],
    suppliers.map((s) => [
      s.code,
      s.name,
      s.contact_name,
      s.email,
      s.phone,
      s.register_date,
      formatDurationSince(s.register_date),
      s.status,
    ])
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-suppliers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
