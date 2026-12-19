import { Op } from 'sequelize';
import { describe, expect, it } from 'vitest';
import { listQuerySchema } from '../schemas/list-query.schema.js';
import { buildOrder, escapeLike, searchWhere } from './paginate.js';

const schema = listQuerySchema(['name', 'createdAt'] as const);

describe('listQuerySchema', () => {
  it('applies defaults', () => {
    expect(schema.parse({})).toEqual({
      page: 1,
      limit: 20,
      q: undefined,
      sort: undefined,
      order: 'asc',
    });
  });
  it('coerces query-string numbers', () => {
    expect(schema.parse({ page: '3', limit: '50' })).toMatchObject({ page: 3, limit: 50 });
  });
  it('caps the page size', () => {
    expect(schema.safeParse({ limit: '101' }).success).toBe(false);
    expect(schema.safeParse({ limit: '0' }).success).toBe(false);
  });
  it('rejects sort keys that are not whitelisted', () => {
    expect(schema.safeParse({ sort: 'passwordHash' }).success).toBe(false);
    expect(schema.safeParse({ sort: 'name' }).success).toBe(true);
  });
  it('treats an empty search as no search', () => {
    expect(schema.parse({ q: '   ' }).q).toBeUndefined();
  });
});

describe('searchWhere', () => {
  it('escapes LIKE wildcards', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });
  it('is undefined without a term', () => {
    expect(searchWhere(['name'], undefined)).toBeUndefined();
  });
  it('matches any column, case-insensitively', () => {
    const where = searchWhere(['name', 'email'], 'ali') as any;
    expect(where[Op.or]).toHaveLength(2);
    expect(where[Op.or][0].name[Op.iLike]).toBe('%ali%');
  });
});

describe('buildOrder', () => {
  const sortMap = { name: 'full_name' };
  it('adds id as a tiebreaker', () => {
    expect(buildOrder({ sort: 'name', order: 'desc' }, sortMap)).toEqual([
      ['full_name', 'DESC'],
      ['id', 'ASC'],
    ]);
  });
  it('falls back to the default order', () => {
    expect(buildOrder({ order: 'asc' }, sortMap)).toEqual([
      ['createdAt', 'DESC'],
      ['id', 'ASC'],
    ]);
  });
});
