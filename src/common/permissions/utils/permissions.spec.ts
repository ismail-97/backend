import { describe, expect, it } from 'vitest';
import { MEMBERSHIP_ROLES } from '../../../database/models/roles.js';
import { AccessPolicy } from '../policies/access.policy.js';
import { omitMoney, omitMoneyFromList } from './omit-money.js';
import { roleAllows } from './role-allows.js';

const rolesWith = (ability: Parameters<typeof roleAllows>[1]) =>
  MEMBERSHIP_ROLES.filter((r) => roleAllows(r, ability));

describe('roleAllows', () => {
  it('lets only owner and admin see money, manage the team and settings, and edit master data', () => {
    for (const a of ['viewMoney', 'manageTeam', 'manageSettings', 'manageMasterData'] as const) {
      expect(rolesWith(a)).toEqual(['owner', 'admin']);
    }
  });
  it('gives the editor shipments, flights, master data to read and shipment prices', () => {
    for (const a of ['operate', 'readMasterData'] as const) {
      expect(rolesWith(a)).toEqual(['owner', 'admin', 'editor']);
    }
  });
  it('shows shipment prices to staff and to customers for their own shipments', () => {
    expect(rolesWith('viewShipmentPrice')).toEqual(['owner', 'admin', 'editor', 'customer']);
  });
  it('keeps the customer to the portal only', () => {
    expect(MEMBERSHIP_ROLES.filter((r) => roleAllows(r, 'usePortal'))).toEqual(['customer']);
    for (const a of ['operate', 'readMasterData', 'viewMoney', 'manageTeam'] as const) {
      expect(roleAllows('customer', a)).toBe(false);
    }
  });
});

describe('omitMoney', () => {
  const row = { id: 1, name: 'Amira', price: 140, total: 3107 };
  it('keeps everything for owner and admin', () => {
    expect(omitMoney(row, 'owner', ['price', 'total'])).toEqual(row);
  });
  it('strips money fields for other roles without mutating the input', () => {
    expect(omitMoney(row, 'editor', ['price', 'total'])).toEqual({ id: 1, name: 'Amira' });
    expect(row.price).toBe(140);
  });
  it('works on lists', () => {
    expect(omitMoneyFromList([row, row], 'customer', ['total'])).toEqual([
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
    expect(policy.usePortal(null)).toBe(false);
  });
  it('follows the role table', () => {
    expect(policy.viewMoney(as('admin'))).toBe(true);
    expect(policy.viewMoney(as('editor'))).toBe(false);
    expect(policy.operate(as('editor'))).toBe(true);
    expect(policy.operate(as('customer'))).toBe(false);
    expect(policy.usePortal(as('customer'))).toBe(true);
  });
});
