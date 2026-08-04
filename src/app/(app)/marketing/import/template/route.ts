import { buildCsv } from "@/lib/csv";

/** GET /marketing/import/template — blank import template with example rows. */
export function GET(): Response {
  const csv = buildCsv(
    ["name", "channel", "start_date", "end_date", "budget", "spend", "attributed_revenue"],
    [
      ["Example Campaign", "Facebook Ads", "2026-08-01", "2026-08-31", "10000.00", "8500.00", "32000.00"],
      ["Another Campaign", "Google Ads", "2026-08-01", "", "5000.00", "0.00", "0.00"],
    ]
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-campaigns-template.csv"',
    },
  });
}
