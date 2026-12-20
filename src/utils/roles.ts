import type { User, UserRole } from '../types/auth';

export const hasRole = (user: User | null, role: UserRole): boolean => {
  return user?.role === role;
};

export const hasAnyRole = (user: User | null, roles: UserRole[]): boolean => {
  if (!user) return false;
  if (!roles || roles.length === 0) return false;
  return roles.includes(user.role);
};

// Backend role names aren't documented in the spec, so match loosely:
// "PortalOwner", "Portal Owner", "portal_owner" all normalise to "portalowner".
const ROLE_ALIASES: Record<string, UserRole> = {
  portalowner: 'portal_owner',
  superadmin: 'portal_owner',
  companyadmin: 'company_admin',
  companyowner: 'company_admin',
  admin: 'admin',
  manager: 'admin',
};

// When a user has several roles, the most privileged one decides their portal.
const PRIORITY: UserRole[] = ['portal_owner', 'company_admin', 'admin'];

/** Maps backend role names to our app role, or null if none are recognised. */
export function mapApiRoles(roles: readonly (string | null | undefined)[] | null | undefined): UserRole | null {
  const mapped = new Set<UserRole>();
  for (const r of roles ?? []) {
    const alias = ROLE_ALIASES[(r ?? '').toLowerCase().replace(/[^a-z]/g, '')];
    if (alias) mapped.add(alias);
  }
  return PRIORITY.find((r) => mapped.has(r)) ?? null;
}
