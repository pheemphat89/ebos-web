import type { ModuleId } from "./plan.types";

/**
 * Modules with a real feature built now route there directly; anything
 * without a real page yet falls back to the generic /modules/[id]
 * "coming soon" page. One place to flip a module over when it's built,
 * used by both Sidebar and the dashboard's ModuleGrid.
 */
export const MODULE_ROUTES: Partial<Record<ModuleId, string>> = {
  sales: "/sales",
  purchase: "/purchasing",
  inventory: "/inventory",
  forecast: "/forecast",
  marketing: "/marketing",
};

export function moduleHref(id: ModuleId): string {
  return MODULE_ROUTES[id] ?? `/modules/${id}`;
}
