import { Database } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { NAVIGATION } from "@/config/navigation";

/**
 * Dashboard.
 *
 * No KPI figures are rendered yet, and none are faked. The database is not
 * connected in this scaffold, so every number would be invented — and an
 * invented KPI on a business dashboard is the one thing guaranteed to be
 * acted on. The screen instead states exactly what is missing and what
 * unblocks it.
 */
export default function DashboardPage() {
  const moduleCount = NAVIGATION.flatMap((g) => g.items).length;

  return (
    <AppShell
      activeHref="/dashboard"
      title="Dashboard"
      subtitle="Business overview"
    >
      <EmptyState
        icon={Database}
        title="No data source connected yet"
        reason="This is a fresh scaffold. Supabase credentials go in .env.local (copy .env.example), then the schema needs creating before any KPI here can show a real figure. Nothing is displayed until then — a dashboard showing invented numbers is worse than one showing none."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Architecture</CardTitle>
            <CardDescription>Per Document/03_PROJECT_STRUCTURE.md</CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            Feature-first. Each feature owns its <code>components/</code>,{" "}
            <code>services/</code>, <code>calculations/</code>, <code>types/</code> and{" "}
            <code>data/</code>. Business maths lives in <code>calculations/</code> as pure
            functions, never inside a component.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Modules</CardTitle>
            <CardDescription>{moduleCount} routes registered in navigation</CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            The sidebar renders from <code>src/config/navigation.ts</code>, so adding a module is
            a data change rather than a component edit.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Next step</CardTitle>
            <CardDescription>What unblocks real numbers</CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            Supply Supabase keys, create the tables in{" "}
            <code>Document/04_DATABASE_DESIGN.md</code>, then build the Product Master feature —
            everything downstream (costs, pricing, sales, analytics) depends on it.
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
