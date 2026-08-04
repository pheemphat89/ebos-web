import "server-only";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { parseRole, canAccessGroup, type Role } from "@/config/roles";
import { NAV_ITEMS, type NavGroupId } from "@/config/navigation";

/**
 * Current role.
 *
 * Read from a cookie because Supabase Auth is not wired yet. Once it is,
 * this is the single function to change: everything else already asks
 * "what may this role do?" rather than reading the cookie itself.
 *
 * This is NOT a security boundary in its present form — a cookie is
 * client-controlled. It gates the UI so the authority model can be built
 * and reviewed now; enforcement has to land in Postgres RLS, keyed off
 * the authenticated user, before any of this is exposed to real users.
 */
export async function getRole(): Promise<Role> {
  const store = await cookies();
  return parseRole(store.get("ebos_role")?.value);
}

/**
 * Guards a page against direct URL access.
 *
 * Hiding a link is not access control — without this, typing
 * /reports/pnl would render it for Staff regardless of the sidebar.
 * Returns 404 rather than a "forbidden" page so the existence of a
 * screen is not disclosed to a role that cannot use it.
 */
export async function requireGroup(group: NavGroupId): Promise<Role> {
  const role = await getRole();
  if (!canAccessGroup(role, group)) notFound();
  return role;
}

/** Looks up which group owns a route, so pages need not restate it. */
export function groupForHref(href: string): NavGroupId | undefined {
  return NAV_ITEMS.find((i) => i.href === href)?.group;
}
