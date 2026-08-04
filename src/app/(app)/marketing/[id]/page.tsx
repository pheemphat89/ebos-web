import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getCampaign } from "@/features/campaigns/services/campaign.repository";
import { CampaignForm } from "@/features/campaigns/components/campaign-form";
import { DeleteCampaignButton } from "@/features/campaigns/components/delete-campaign-button";
import { roas, budgetRemaining } from "@/domain/marketing/roas.calc";
import { Card } from "@/components/ui/card";
import { formatTHB } from "@/lib/format";

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await requireDashboardSession();
  const campaign = await getCampaign(data.companyId, id);
  if (!campaign) notFound();

  const r = roas(campaign.attributed_revenue, campaign.spend);
  const remaining = budgetRemaining(campaign.budget, campaign.spend);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/marketing"
    >
      <Link href={"/marketing" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to marketing
      </Link>

      <div className="mb-6 mt-3 flex items-center justify-between">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">{campaign.name}</h1>
        <DeleteCampaignButton campaignId={campaign.id} campaignName={campaign.name} />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs text-[var(--color-ink-muted)]">ROAS</div>
          <div className="mt-1 font-[var(--font-mono)] text-lg font-semibold text-[var(--color-ink)]">
            {r !== null ? `${r.toFixed(2)}x` : "—"}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--color-ink-muted)]">Budget remaining</div>
          <div
            className={`mt-1 font-[var(--font-mono)] text-lg font-semibold ${
              remaining < 0 ? "text-[var(--color-danger)]" : "text-[var(--color-ink)]"
            }`}
          >
            {formatTHB(remaining)}
          </div>
        </Card>
      </div>

      <CampaignForm campaign={campaign} />
    </AppShell>
  );
}
