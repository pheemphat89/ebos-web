import type { Route } from "next";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Sparkles,
  PencilLine,
  PlusCircle,
  ArrowLeftRight,
  FileText,
  Grid3x3,
  CalendarRange,
  TrendingUp,
  Wallet,
  Boxes,
  Database,
  Settings,
} from "lucide-react";

/**
 * Single source of truth for navigation, mirroring the structure in
 * Document/New Layout EBOS.
 *
 * The grouping encodes a real distinction worth preserving: `execution`
 * is where data is entered, `reports` is where it is read back, and
 * `operations` is where it is analysed. The same subject (sales) appears
 * in both Execution and Operations because recording a sale and studying
 * sales are different jobs done by different people.
 *
 * Labels are dictionary keys resolved through lib/i18n, not literals —
 * 06_DEVELOPMENT_RULE forbids hardcoded values in UI.
 */

export type NavGroupId =
  | "overview"
  | "execution"
  | "reports"
  | "planning"
  | "operations"
  | "configuration";

export interface NavItem {
  /** Typed against the real route tree — `typedRoutes` fails the build on a broken link. */
  href: Route;
  /** Key into CHROME in lib/i18n.ts. */
  labelKey: string;
  icon: LucideIcon;
  group: NavGroupId;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard, group: "overview" },
  { href: "/analysis", labelKey: "analysis", icon: ChartNoAxesCombined, group: "overview" },
  { href: "/ai", labelKey: "aiAgents", icon: Sparkles, group: "overview" },

  { href: "/execution/sales", labelKey: "salesEntry", icon: PencilLine, group: "execution" },
  { href: "/execution/purchase-order", labelKey: "poEntry", icon: PlusCircle, group: "execution" },
  { href: "/execution/ar-ap", labelKey: "arApEntry", icon: ArrowLeftRight, group: "execution" },

  { href: "/reports/pnl", labelKey: "pnlReport", icon: FileText, group: "reports" },
  { href: "/reports/psi", labelKey: "psiReport", icon: Grid3x3, group: "reports" },

  { href: "/planning/budget", labelKey: "budgetForecast", icon: CalendarRange, group: "planning" },

  { href: "/sales", labelKey: "sales", icon: TrendingUp, group: "operations" },
  { href: "/finance", labelKey: "finance", icon: Wallet, group: "operations" },
  { href: "/inventory", labelKey: "inventory", icon: Boxes, group: "operations" },

  { href: "/data-setup", labelKey: "dataSetup", icon: Database, group: "configuration" },
  { href: "/settings", labelKey: "settings", icon: Settings, group: "configuration" },
];

export const NAV_GROUP_ORDER: readonly NavGroupId[] = [
  "overview",
  "execution",
  "reports",
  "planning",
  "operations",
  "configuration",
];

export const APP_NAME = "EBOS";
export const APP_SUBTITLE_KEY = "analysis";
