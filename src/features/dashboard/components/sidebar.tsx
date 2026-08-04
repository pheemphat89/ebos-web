import Link from "next/link";
import {
  Lock,
  Database,
  Package,
  Truck,
  Calculator,
  LayoutDashboard,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  TrendingUp,
  Workflow,
  BarChart3,
  Wallet,
} from "lucide-react";
import type { ModuleViewModel } from "../services/dashboard.service";
import { moduleHref } from "@/domain/plans/module-routes";
import { getReportsByDepartment, type ReportDepartment } from "@/domain/analytics/report-catalog";
import { PLANNING_CATALOG } from "@/domain/analytics/planning-catalog";
import type { Dictionary, Locale } from "@/lib/i18n/dictionary";
import { cn } from "@/lib/utils";

interface SidebarProps {
  modules: ModuleViewModel[];
  activeHref: string;
  dict: Dictionary;
  locale: Locale;
}

const ANALYTICS_DEPARTMENTS: { key: ReportDepartment; labelKey: keyof Dictionary["nav"] }[] = [
  { key: "sales", labelKey: "salesDept" },
  { key: "marketing", labelKey: "marketingDept" },
  { key: "operation", labelKey: "operationDept" },
  { key: "crm", labelKey: "crmDept" },
  { key: "accounting", labelKey: "accountingDept" },
];

/**
 * Left nav restructured into 4 layers (Executive Dashboard / Execution /
 * Analytics / Planning) per product spec. Analytics alone has ~38 report
 * entries across 5 departments, so those (and Execution's denser
 * departments) use native <details>/<summary> — collapsible with zero
 * client JS, keeping this a Server Component like before. Existing
 * plan-gating for sales/purchase/inventory/forecast/marketing/crm/
 * cs_chat/operations/hr is preserved exactly; only the grouping/labels
 * around them changed.
 */
export function Sidebar({ modules, activeHref, dict, locale }: SidebarProps) {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const mod = (id: ModuleViewModel["id"]) => byId.get(id);

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col gap-5 overflow-y-auto bg-[var(--color-sidebar)] px-4 py-6 text-[var(--color-sidebar-foreground)]">
      <div className="flex items-center gap-2 px-2">
        <div className="h-6 w-6 rounded-md bg-[var(--color-sidebar-accent)]" />
        <span className="font-[var(--font-display)] text-sm font-semibold text-white">EBOS</span>
      </div>

      <NavItem
        href="/data-sources"
        icon={<Database className="h-4 w-4" />}
        label={dict.nav.dataSources}
        active={activeHref === "/data-sources"}
      />

      {/* --- Layer 1: Executive Dashboard --- */}
      <LayerGroup
        label={dict.nav.executiveDashboard}
        activeHref={activeHref}
        childHrefs={["/dashboard", "/dashboard/brief", "/dashboard/alerts", "/dashboard/recommendations", "/dashboard/trend", moduleHref("forecast")]}
      >
        <NavItem href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} label={dict.nav.kpiSummary} active={activeHref === "/dashboard"} />
        <NavItem href="/dashboard/brief" icon={<Sparkles className="h-4 w-4" />} label={dict.nav.aiExecutiveBrief} active={activeHref === "/dashboard/brief"} />
        <NavItem href="/dashboard/alerts" icon={<AlertTriangle className="h-4 w-4" />} label={dict.nav.alertCenter} active={activeHref === "/dashboard/alerts"} />
        <NavItem href="/dashboard/recommendations" icon={<Lightbulb className="h-4 w-4" />} label={dict.nav.aiRecommendation} active={activeHref === "/dashboard/recommendations"} />
        <NavItem href="/dashboard/trend" icon={<TrendingUp className="h-4 w-4" />} label={dict.nav.trend} active={activeHref === "/dashboard/trend"} />
        <ModuleNavItem module={mod("forecast")} href={moduleHref("forecast")} label={dict.nav.forecast} activeHref={activeHref} />
      </LayerGroup>

      {/* --- Catalog: foundational master data, ungated --- */}
      <LayerGroup label={dict.nav.catalog} activeHref={activeHref} childHrefs={["/products", "/suppliers", "/costing"]}>
        <NavItem href="/products" icon={<Package className="h-4 w-4" />} label={dict.nav.products} active={activeHref === "/products"} />
        <NavItem href="/suppliers" icon={<Truck className="h-4 w-4" />} label={dict.nav.suppliers} active={activeHref === "/suppliers"} />
        <NavItem href="/costing" icon={<Calculator className="h-4 w-4" />} label={dict.nav.costing} active={activeHref === "/costing"} />
      </LayerGroup>

      {/* --- Layer 2: Execution (Day-to-Day Operation) --- */}
      <LayerGroup
        label={dict.nav.execution}
        icon={<Workflow className="h-4 w-4" />}
        activeHref={activeHref}
        childHrefs={[
          moduleHref("sales"),
          moduleHref("marketing"),
          "/purchasing",
          "/inventory",
          moduleHref("operations"),
          moduleHref("crm"),
          moduleHref("cs_chat"),
          "/accounting",
          moduleHref("hr"),
        ]}
      >
        <ModuleNavItem module={mod("sales")} href={moduleHref("sales")} label={dict.nav.salesDept} activeHref={activeHref} />
        <ModuleNavItem module={mod("marketing")} href={moduleHref("marketing")} label={dict.nav.marketingDept} activeHref={activeHref} />
        <SubGroup label={dict.nav.operationDept} activeHref={activeHref} childHrefs={["/purchasing", "/inventory", moduleHref("operations")]}>
          <ModuleNavItem module={mod("purchase")} href={moduleHref("purchase")} label={dict.nav.purchasing} activeHref={activeHref} indent />
          <ModuleNavItem module={mod("inventory")} href={moduleHref("inventory")} label={dict.nav.inventory} activeHref={activeHref} indent />
          <ModuleNavItem module={mod("operations")} href={moduleHref("operations")} label={dict.nav.operations} activeHref={activeHref} indent />
        </SubGroup>
        <SubGroup label={dict.nav.crmDept} activeHref={activeHref} childHrefs={[moduleHref("crm"), moduleHref("cs_chat")]}>
          <ModuleNavItem module={mod("crm")} href={moduleHref("crm")} label={dict.nav.crm} activeHref={activeHref} indent />
          <ModuleNavItem module={mod("cs_chat")} href={moduleHref("cs_chat")} label={dict.nav.csChat} activeHref={activeHref} indent />
        </SubGroup>
        <NavItem href="/accounting" label={dict.nav.accountingDept} active={activeHref === "/accounting"} />
        <ModuleNavItem module={mod("hr")} href={moduleHref("hr")} label={dict.nav.hr} activeHref={activeHref} />
      </LayerGroup>

      {/* --- Layer 3: Analytics (Report) --- */}
      <LayerGroup
        label={dict.nav.analytics}
        icon={<BarChart3 className="h-4 w-4" />}
        activeHref={activeHref}
        childHrefs={ANALYTICS_DEPARTMENTS.flatMap(({ key }) => getReportsByDepartment(key).map((r) => r.href ?? `/analytics/${r.slug}`))}
      >
        {ANALYTICS_DEPARTMENTS.map(({ key, labelKey }) => {
          const reports = getReportsByDepartment(key);
          const hrefs = reports.map((r) => r.href ?? `/analytics/${r.slug}`);
          return (
            <SubGroup key={key} label={dict.nav[labelKey]} activeHref={activeHref} childHrefs={hrefs}>
              {reports.map((r) => (
                <NavItem
                  key={r.slug}
                  href={r.href ?? `/analytics/${r.slug}`}
                  label={locale === "th" ? r.labelTh : r.labelEn}
                  active={activeHref === (r.href ?? `/analytics/${r.slug}`)}
                  indent
                />
              ))}
            </SubGroup>
          );
        })}
      </LayerGroup>

      {/* --- Layer 4: Planning (Budget) --- */}
      <LayerGroup
        label={dict.nav.planning}
        icon={<Wallet className="h-4 w-4" />}
        activeHref={activeHref}
        childHrefs={PLANNING_CATALOG.map((p) => p.href ?? `/planning/${p.slug}`)}
      >
        {PLANNING_CATALOG.map((p) => {
          const href = p.href ?? `/planning/${p.slug}`;
          return (
            <NavItem key={p.slug} href={href} label={locale === "th" ? p.labelTh : p.labelEn} active={activeHref === href} />
          );
        })}
      </LayerGroup>
    </aside>
  );
}

/** Top-level layer section — collapsible like SubGroup, defaults open when it contains the active route. */
function LayerGroup({
  label,
  icon,
  activeHref,
  childHrefs,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  activeHref: string;
  childHrefs: string[];
  children: React.ReactNode;
}) {
  const containsActive = childHrefs.includes(activeHref);
  return (
    <details open={containsActive} className="group flex flex-col gap-1">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/30 hover:text-white/50">
        {icon}
        <span className="flex-1">{label}</span>
        <span className="text-[10px] transition-transform group-open:rotate-90">▸</span>
      </summary>
      <div className="flex flex-col gap-1">{children}</div>
    </details>
  );
}

/** Collapsible sub-section (Operation Dept, CRM Dept, each Analytics department) — native <details>, no client JS. */
function SubGroup({
  label,
  activeHref,
  childHrefs,
  children,
}: {
  label: string;
  activeHref: string;
  childHrefs: string[];
  children: React.ReactNode;
}) {
  const containsActive = childHrefs.includes(activeHref);
  return (
    <details open={containsActive} className="group">
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-[13px] text-[var(--color-sidebar-foreground)] hover:bg-white/5 hover:text-white",
          containsActive && "text-white"
        )}
      >
        <span className="flex-1">{label}</span>
        <span className="text-[10px] text-white/40 transition-transform group-open:rotate-90">▸</span>
      </summary>
      <div className="ml-1 flex flex-col gap-1 border-l border-white/10 pl-2 pt-1">{children}</div>
    </details>
  );
}

/** Wraps NavItem with the standard plan-gated lock/tooltip behavior shared by every module-backed nav entry. */
function ModuleNavItem({
  module,
  href,
  label,
  activeHref,
  indent,
}: {
  module: ModuleViewModel | undefined;
  href: string;
  label: string;
  activeHref: string;
  indent?: boolean;
}) {
  if (!module) return null;
  return (
    <NavItem
      href={module.unlocked ? href : "/settings#plan"}
      label={label}
      locked={!module.unlocked}
      lockedBy={module.unlocksOnPlan}
      active={activeHref === href}
      indent={indent}
    />
  );
}

function NavItem({
  href,
  icon,
  label,
  active,
  locked,
  lockedBy,
  indent,
}: {
  href?: string;
  icon?: React.ReactNode;
  label: string;
  active?: boolean;
  locked?: boolean;
  lockedBy?: string | null;
  indent?: boolean;
}) {
  const className = cn(
    "flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-[13px]",
    indent && "text-[12.5px]",
    active && "bg-[var(--color-sidebar-active)] text-white",
    locked && "opacity-40 hover:opacity-70",
    !active && !locked && "text-[var(--color-sidebar-foreground)] hover:bg-white/5 hover:text-white"
  );
  const title = locked && lockedBy ? `Included in the ${lockedBy} plan — click to change plan` : undefined;
  const content = (
    <>
      {icon}
      <span className="flex-1">{label}</span>
      {locked && <Lock className="h-3 w-3" />}
    </>
  );

  if (!href) {
    return (
      <div className={className} title={title}>
        {content}
      </div>
    );
  }

  return (
    <Link href={href as never} className={className} title={title}>
      {content}
    </Link>
  );
}
