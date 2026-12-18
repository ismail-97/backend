import type { MembershipRole } from '../../../database/models/roles.js';
import { ABILITY_ROLES, type Ability } from '../types/ability.types.js';

export function roleAllows(role: MembershipRole, ability: Ability): boolean {
  return (ABILITY_ROLES[ability] as readonly MembershipRole[]).includes(role);
}
