import { buildCsv } from "@/lib/csv";

/** GET /suppliers/import/template — blank import template with example rows. */
export function GET(): Response {
  const csv = buildCsv(
    ["code", "name", "contact_name", "email", "phone", "register_date"],
    [
      ["SUP-001", "Example Supplier Co.", "Contact Name", "contact@supplier.example", "081-234-5678", "2025-01-15"],
      ["SUP-002", "Another Vendor Ltd.", "", "", "", ""],
    ]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-suppliers-template.csv"',
    },
  });
}
