export const MEMBERSHIP_ROLES = [
  'owner',
  'admin',
  'dispatcher',
  'warehouse',
  'courier',
  'viewer',
] as const;
export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];
/** Roles that can be granted through an invitation (never `owner`). */
export type InvitableRole = Exclude<MembershipRole, 'owner'>;
