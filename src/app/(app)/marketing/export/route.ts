import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { listCampaigns } from "@/features/campaigns/services/campaign.repository";
import { roas } from "@/domain/marketing/roas.calc";
import { buildCsv } from "@/lib/csv";

/** GET /marketing/export — column names match the import format, plus computed ROAS. */
export async function GET(): Promise<Response> {
  const { companyId } = await requireCompanySession();
  const campaigns = await listCampaigns(companyId);

  const csv = buildCsv(
    ["name", "channel", "start_date", "end_date", "budget", "spend", "attributed_revenue", "roas"],
    campaigns.map((c) => [
      c.name,
      c.channel,
      c.start_date,
      c.end_date,
      c.budget.toFixed(2),
      c.spend.toFixed(2),
      c.attributed_revenue.toFixed(2),
      roas(c.attributed_revenue, c.spend)?.toFixed(2) ?? "",
    ])
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-campaigns-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
