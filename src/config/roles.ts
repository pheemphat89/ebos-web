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
 *   Planning                Yes       Yes
 *   Report                  Yes       Yes
 *   Configuration                     Yes
 *
 * Note two deliberate asymmetries that are easy to misread as mistakes:
 * Manager cannot use Execution (they review and plan; they do not enter
 * transactions), and Staff cannot see Overview (the executive summary is
 * not theirs). Both are taken directly from the specification.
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
  planning: ["manager", "owner"],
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

export function parseRole(value: string | undefined): Role {
  return (ROLES as readonly string[]).includes(value ?? "") ? (value as Role) : DEFAULT_ROLE;
}
