import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Package,
  Truck,
  Calculator,
  Tag,
  ShoppingCart,
  Boxes,
  ClipboardList,
  BarChart3,
  TrendingUp,
  Wallet,
  Sparkles,
  Settings,
} from "lucide-react";

/**
 * Single source of truth for the left navigation.
 *
 * Per 06_DEVELOPMENT_RULE ("no hardcoded values inside UI"), the Sidebar
 * renders whatever this file declares rather than hard-coding links — so
 * adding a module is a data change, not a component edit.
 *
 * Groups mirror the Core Modules in 01_PROJECT_OVERVIEW.md, ordered by the
 * dependency chain in 04_DATABASE_DESIGN.md:
 *   Products -> Costs -> Pricing -> Sales -> Analytics
 */

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Rendered but not yet backed by a feature — shown with a "Soon" chip. */
  planned?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAVIGATION: readonly NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Master Data",
    items: [
      { href: "/products", label: "Products", icon: Package },
      { href: "/suppliers", label: "Suppliers", icon: Truck },
    ],
  },
  {
    label: "Costing & Pricing",
    items: [
      { href: "/costing", label: "Cost Engine", icon: Calculator },
      { href: "/pricing", label: "Pricing Engine", icon: Tag },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/sales", label: "Sales", icon: ShoppingCart },
      { href: "/purchasing", label: "Purchasing", icon: ClipboardList },
      { href: "/inventory", label: "Inventory", icon: Boxes },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/forecast", label: "Forecast", icon: TrendingUp },
      { href: "/finance", label: "Finance", icon: Wallet },
      { href: "/ai", label: "AI Copilot", icon: Sparkles },
    ],
  },
  {
    label: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

export const APP_NAME = "EBOS";
export const APP_TAGLINE = "Enterprise Business Operating System";
