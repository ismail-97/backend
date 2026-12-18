import type { MembershipRole } from '../../../database/models/roles.js';

/** What a role may do. Add an ability here and in `access.policy.ts` together. */
export const ABILITY_ROLES = {
  viewMoney: ['owner', 'admin'],
  manageTeam: ['owner', 'admin'],
  manageSettings: ['owner', 'admin'],
  writeOperations: ['owner', 'admin', 'dispatcher', 'warehouse'],
} as const satisfies Record<string, readonly MembershipRole[]>;

export type Ability = keyof typeof ABILITY_ROLES;
