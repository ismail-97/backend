import { describe, expect, it } from 'vitest';
import { MEMBERSHIP_ROLES } from '../../../database/models/roles.js';
import { AccessPolicy } from '../policies/access.policy.js';
import { omitMoney, omitMoneyFromList } from './omit-money.js';
import { roleAllows } from './role-allows.js';

describe('roleAllows', () => {
  it('lets only owner and admin see money', () => {
    const allowed = MEMBERSHIP_ROLES.filter((r) => roleAllows(r, 'viewMoney'));
    expect(allowed).toEqual(['owner', 'admin']);
  });
  it('keeps team management to owner and admin', () => {
    expect(roleAllows('dispatcher', 'manageTeam')).toBe(false);
    expect(roleAllows('admin', 'manageTeam')).toBe(true);
  });
  it('does not let viewers or couriers write operations', () => {
    expect(roleAllows('viewer', 'writeOperations')).toBe(false);
    expect(roleAllows('courier', 'writeOperations')).toBe(false);
  });
});

describe('omitMoney', () => {
  const row = { id: 1, name: 'Amira', price: 140, total: 3107 };
  it('keeps everything for owner and admin', () => {
    expect(omitMoney(row, 'owner', ['price', 'total'])).toEqual(row);
  });
  it('strips money fields for other roles without mutating the input', () => {
    expect(omitMoney(row, 'dispatcher', ['price', 'total'])).toEqual({ id: 1, name: 'Amira' });
    expect(row.price).toBe(140);
  });
  it('works on lists', () => {
    expect(omitMoneyFromList([row, row], 'warehouse', ['total'])).toEqual([
      { id: 1, name: 'Amira', price: 140 },
      { id: 1, name: 'Amira', price: 140 },
    ]);
  });
});

describe('AccessPolicy', () => {
  const policy = new AccessPolicy();
  const as = (role: string) => ({ role }) as never;
  it('denies guests', () => {
    expect(policy.viewMoney(null)).toBe(false);
  });
  it('follows the role table', () => {
    expect(policy.viewMoney(as('admin'))).toBe(true);
    expect(policy.viewMoney(as('courier'))).toBe(false);
    expect(policy.writeOperations(as('warehouse'))).toBe(true);
  });
});
