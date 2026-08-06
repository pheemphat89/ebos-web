import type { NavGroupId } from "./navigation";

/**
 * Authority model.
 *
 * Three roles, and access is granted per navigation group rather than per
 * page — a group is a coherent job function, so gating there keeps the
 * matrix small enough to reason about and means a new page inherits the
 * right permission by virtue of the group it belongs to.
 *
 * Matrix as specified:
 *
 *   Access          Staff   Manager   Owner
 *   Overview                          Yes
 *   Execution       Yes               Yes
 *   Operation       Yes     Yes       Yes
 *   Report                  Yes       Yes
 *   Configuration                     Yes
 *
 * Note two deliberate asymmetries that are easy to misread as mistakes:
 * Manager cannot use Execution (they review and plan; they do not enter
 * transactions), and Staff cannot see Overview (the executive summary is
 * not theirs). Both are taken directly from the specification.
 *
 * Budget & Forecast has no row of its own: it carries no data that is not
 * already the P&L's, so it lives inside Reports rather than as a nav group
 * with its own line in this table.
 */

export type Role = "staff" | "manager" | "owner";

export const ROLES: readonly Role[] = ["staff", "manager", "owner"];

export const ROLE_LABELS: Record<Role, { en: string; th: string }> = {
  staff: { en: "Staff", th: "พนักงาน" },
  manager: { en: "Manager", th: "ผู้จัดการ" },
  owner: { en: "Owner", th: "เจ้าของกิจการ" },
};

const GROUP_ACCESS: Record<NavGroupId, readonly Role[]> = {
  overview: ["owner"],
  execution: ["staff", "owner"],
  operations: ["staff", "manager", "owner"],
  reports: ["manager", "owner"],
  configuration: ["owner"],
};

export function canAccessGroup(role: Role, group: NavGroupId): boolean {
  return GROUP_ACCESS[group].includes(role);
}

/** Groups this role may see, in the order the navigation declares them. */
export function allowedGroups(role: Role): NavGroupId[] {
  return (Object.keys(GROUP_ACCESS) as NavGroupId[]).filter((g) => canAccessGroup(role, g));
}

export const ROLE_COOKIE = "ebos_role";
export const DEFAULT_ROLE: Role = "owner";

/**
 * `fallback` is explicit at every call site rather than defaulted, because
 * the safe answer differs by context: an unrecognised cookie on a local
 * machine should land on DEFAULT_ROLE, but a signed-in user with no role
 * row must land on the LEAST privileged role. Making the caller state
 * which it wants stops the permissive case from being inherited by
 * accident.
 */
export function parseRole(value: string | undefined, fallback: Role = DEFAULT_ROLE): Role {
  return (ROLES as readonly string[]).includes(value ?? "") ? (value as Role) : fallback;
}
