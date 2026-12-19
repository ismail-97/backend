import { describe, expect, it } from 'vitest';
import { normalizeDefaults } from './defaults.js';

describe('normalizeDefaults', () => {
  it('leaves an empty list alone', () => {
    expect(normalizeDefaults([])).toEqual([]);
  });
  it('makes the first row the default when none is marked', () => {
    const out = normalizeDefaults([{ isDefault: false }, { isDefault: false }]);
    expect(out.map((i) => i.isDefault)).toEqual([true, false]);
  });
  it('keeps the marked default', () => {
    const out = normalizeDefaults([{ isDefault: false }, { isDefault: true }]);
    expect(out.map((i) => i.isDefault)).toEqual([false, true]);
  });
  it('rejects more than one default', () => {
    expect(() => normalizeDefaults([{ isDefault: true }, { isDefault: true }])).toThrow();
  });
});
