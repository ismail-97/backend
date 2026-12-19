export const MEMBERSHIP_ROLES = ['owner', 'admin', 'editor', 'customer'] as const;
export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];
/** Staff roles that a team invitation can grant. `customer` is only granted from a customer record. */
export const INVITABLE_ROLES = ['admin', 'editor'] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];
/** Roles an invitation row can carry (customer invitations come from a customer record). */
export type InvitationRole = InvitableRole | 'customer';
