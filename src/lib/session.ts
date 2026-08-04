import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/database/services/supabase-server";
import { parseRole, canAccessGroup, DEFAULT_ROLE, type Role } from "@/config/roles";
import { NAV_ITEMS, type NavGroupId } from "@/config/navigation";

export interface Session {
  role: Role;
  email: string | null;
  /** True when the role came from the database rather than the dev cookie. */
  authenticated: boolean;
}

/**
 * Resolves the acting role.
 *
 * Order matters. A signed-in user's role comes from `user_roles`, which
 * the client cannot forge — that is the real authority. The cookie is
 * consulted ONLY when nobody is signed in, so local work is possible
 * before auth is configured; it can never override a real session, which
 * is what stops someone from signing in as staff and setting a cookie to
 * become owner.
 */
export async function getSession(): Promise<Session> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      // A signed-in user with no row is deliberately the LEAST privileged
      // role, not the default. Absence of a grant is not a grant.
      const role = parseRole(typeof data?.role === "string" ? data.role : undefined, "staff");
      return { role, email: user.email ?? null, authenticated: true };
    }
  } catch {
    // Supabase unreachable or user_roles not created yet. Fall through to
    // the dev cookie rather than locking the app out entirely.
  }

  const store = await cookies();
  return {
    role: parseRole(store.get("ebos_role")?.value, DEFAULT_ROLE),
    email: null,
    authenticated: false,
  };
}

export async function getRole(): Promise<Role> {
  return (await getSession()).role;
}

/**
 * Guards a page against direct URL access.
 *
 * Hiding a sidebar link is not access control — without this, typing
 * /reports/pnl would render it for Staff regardless of the navigation.
 * Returns 404 rather than a forbidden page, so the existence of a screen
 * is not disclosed to a role that cannot use it.
 */
export async function requireGroup(group: NavGroupId): Promise<Role> {
  const { role } = await getSession();
  if (!canAccessGroup(role, group)) notFound();
  return role;
}

/** For pages that require a real signed-in user rather than a dev cookie. */
export async function requireAuth(): Promise<Session> {
  const session = await getSession();
  if (!session.authenticated) redirect("/login");
  return session;
}

/** Looks up which group owns a route, so pages need not restate it. */
export function groupForHref(href: string): NavGroupId | undefined {
  return NAV_ITEMS.find((i) => i.href === href)?.group;
}
