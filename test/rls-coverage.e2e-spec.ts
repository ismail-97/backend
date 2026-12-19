import type { Sequelize } from 'sequelize-typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeAll, resetDatabase } from './helpers.js';

/**
 * Tables deliberately outside RLS: they are looked up before any tenant is known (sign-in, refresh, email links).
 * `refresh_tokens` has a tenant_id, but only as the session's active company, not as an isolation boundary.
 * Adding a table here is a deliberate decision: a new table that is neither tenant-scoped nor listed fails below.
 */
const GLOBAL_TABLES = new Set([
  'users',
  'tenants',
  'refresh_tokens',
  'auth_tokens',
  'schema_migrations',
  'countries',
]);

interface TableInfo {
  table: string;
  hasTenantId: boolean;
  rls: boolean;
  forced: boolean;
  policies: number;
  appCanWrite: boolean;
}

let owner: Sequelize;
let tables: TableInfo[];

beforeAll(async () => {
  owner = await resetDatabase();
  const [rows] = await owner.query(`
    SELECT c.relname AS "table",
           EXISTS (SELECT 1 FROM information_schema.columns k
                   WHERE k.table_schema = 'public' AND k.table_name = c.relname AND k.column_name = 'tenant_id') AS "hasTenantId",
           c.relrowsecurity AS rls,
           c.relforcerowsecurity AS forced,
           (SELECT count(*)::int FROM pg_policy p WHERE p.polrelid = c.oid) AS policies,
           has_table_privilege('shiply_app', c.oid, 'INSERT') AS "appCanWrite"
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
    ORDER BY c.relname`);
  tables = rows as TableInfo[];
});

afterAll(() => closeAll(undefined, owner));

describe('row-level security coverage', () => {
  it('finds the schema', () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  it('every table with tenant_id has RLS enabled, forced, and at least one policy', () => {
    const broken = tables
      .filter((t) => t.hasTenantId && !GLOBAL_TABLES.has(t.table))
      .filter((t) => !t.rls || !t.forced || t.policies === 0)
      .map((t) => `${t.table} (rls=${t.rls}, forced=${t.forced}, policies=${t.policies})`);
    expect(broken).toEqual([]);
  });

  it('every table is either tenant-scoped or explicitly listed as global', () => {
    const unknown = tables
      .filter((t) => !t.hasTenantId && !GLOBAL_TABLES.has(t.table))
      .map((t) => t.table);
    expect(unknown).toEqual([]);
  });

  it('the runtime role can write the tenant tables it needs to', () => {
    const noAccess = tables
      .filter((t) => t.hasTenantId && !GLOBAL_TABLES.has(t.table) && !t.appCanWrite)
      .map((t) => t.table);
    expect(noAccess).toEqual([]);
  });
});
