import type { Route } from "next";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Sparkles,
  PencilLine,
  PlusCircle,
  ArrowLeftRight,
  PackagePlus,
  FileText,
  Grid3x3,
  CalendarRange,
  TrendingUp,
  Wallet,
  Boxes,
  Database,
  Wrench,
  Settings,
} from "lucide-react";

/**
 * Single source of truth for navigation.
 *
 * The grouping encodes a real distinction: `execution` is where data is
 * entered, `reports` is where it is read back, and `operations` is where
 * it is analysed. That split is also the unit of authority — see
 * config/roles.ts, which grants access per group.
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

  { href: "/execution/product", labelKey: "createProduct", icon: PackagePlus, group: "execution" },
  { href: "/execution/sales", labelKey: "salesEntry", icon: PencilLine, group: "execution" },
  { href: "/execution/purchase-order", labelKey: "poEntry", icon: PlusCircle, group: "execution" },
  { href: "/execution/ar-ap", labelKey: "arApEntry", icon: ArrowLeftRight, group: "execution" },

  { href: "/reports/pnl", labelKey: "pnlReport", icon: FileText, group: "reports" },
  { href: "/reports/psi", labelKey: "psiReport", icon: Grid3x3, group: "reports" },

  { href: "/planning/budget", labelKey: "budgetForecast", icon: CalendarRange, group: "planning" },

  { href: "/sales", labelKey: "sales", icon: TrendingUp, group: "operations" },
  { href: "/finance", labelKey: "finance", icon: Wallet, group: "operations" },
  { href: "/inventory", labelKey: "inventory", icon: Boxes, group: "operations" },

  // Configuration holds setup and developer tooling. Owner-only, so the
  // things that can reshape the system live behind a single authority.
  { href: "/data-setup", labelKey: "dataSetup", icon: Database, group: "configuration" },
  { href: "/developer", labelKey: "developerTools", icon: Wrench, group: "configuration" },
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
