import type { MembershipRole } from '../../../database/models/roles.js';
import { roleAllows } from './role-allows.js';

/** Removes money fields from a response unless the role may see them. Call it in every service that returns prices. */
export function omitMoney<T extends object, K extends keyof T>(
  value: T,
  role: MembershipRole,
  fields: readonly K[],
): Omit<T, K> | T {
  if (roleAllows(role, 'viewMoney')) return value;
  const copy = { ...value };
  for (const f of fields) delete copy[f];
  return copy;
}

export function omitMoneyFromList<T extends object, K extends keyof T>(
  items: readonly T[],
  role: MembershipRole,
  fields: readonly K[],
) {
  return items.map((i) => omitMoney(i, role, fields));
}
