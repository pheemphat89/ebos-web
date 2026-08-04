import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { CsvImportPanel } from "@/components/csv-import-panel";
import { importCampaignsAction } from "@/features/campaigns/actions/campaign.actions";

export default async function ImportCampaignsPage() {
  const { data } = await requireDashboardSession();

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
      <h1 className="mb-6 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        Import campaigns
      </h1>
      <CsvImportPanel
        title="Import campaigns from CSV"
        description="Every row creates a new campaign — there's no matching key to update an existing one."
        columns={[
          { key: "name", label: "Name", required: true },
          { key: "channel", label: "Channel", required: true },
          { key: "start_date", label: "Start date", required: true },
          { key: "end_date", label: "End date" },
          { key: "budget", label: "Budget" },
          { key: "spend", label: "Spend" },
          { key: "attributed_revenue", label: "Attributed revenue" },
        ]}
        action={importCampaignsAction}
        templateHref="/marketing/import/template"
      />
    </AppShell>
  );
}
