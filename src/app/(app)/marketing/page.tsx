import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listCampaigns } from "@/features/campaigns/services/campaign.repository";
import { roas } from "@/domain/marketing/roas.calc";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { formatTHB } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

export default async function MarketingPage() {
  const { data } = await requireDashboardSession();
  const [campaigns, locale] = await Promise.all([listCampaigns(data.companyId), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/marketing"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "การตลาด & โฆษณา" : "Marketing & ads"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t
              ? `แคมเปญ ${campaigns.length} รายการ — งบ รายได้ที่อ้างอิง และ ROAS`
              : `${campaigns.length} campaign${campaigns.length === 1 ? "" : "s"} — spend, attributed revenue, and ROAS.`}
          </p>
        </div>
        <div className="flex gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/marketing/export" className={buttonVariants({ variant: "outline" })}>
            {t ? "ส่งออก CSV" : "Export CSV"}
          </a>
          <Link href={"/marketing/import" as never} className={buttonVariants({ variant: "outline" })}>
            {t ? "นำเข้า CSV" : "Import CSV"}
          </Link>
          <Link href={"/marketing/new" as never} className={buttonVariants({ variant: "brand" })}>
            {t ? "+ แคมเปญใหม่" : "+ New campaign"}
          </Link>
        </div>
      </div>

      {campaigns.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {t ? "ยังไม่มีแคมเปญ" : "No campaigns yet."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "แคมเปญ" : "Campaign"}</TableHead>
              <TableHead>{t ? "ช่องทาง" : "Channel"}</TableHead>
              <TableHead>{t ? "วันที่" : "Dates"}</TableHead>
              <TableHead className="text-right">{t ? "งบประมาณ" : "Budget"}</TableHead>
              <TableHead className="text-right">{t ? "ใช้จ่ายแล้ว" : "Spend"}</TableHead>
              <TableHead className="text-right">{t ? "รายได้ที่อ้างอิง" : "Attributed revenue"}</TableHead>
              <TableHead className="text-right">ROAS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => {
              const r = roas(c.attributed_revenue, c.spend);
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link
                      href={`/marketing/${c.id}` as never}
                      className="font-medium hover:text-[var(--color-warning)] hover:underline"
                    >
                      {c.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-ink-muted)]">{c.channel}</TableCell>
                  <TableCell className="text-[var(--color-ink-muted)]">
                    {c.start_date}
                    {c.end_date ? ` – ${c.end_date}` : ""}
                  </TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(c.budget)}</TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(c.spend)}</TableCell>
                  <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(c.attributed_revenue)}</TableCell>
                  <TableCell
                    className={`text-right font-[var(--font-mono)] text-xs font-semibold ${
                      r !== null && r >= 1 ? "text-[var(--color-success)]" : r !== null ? "text-[var(--color-danger)]" : ""
                    }`}
                  >
                    {r !== null ? `${r.toFixed(2)}x` : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
