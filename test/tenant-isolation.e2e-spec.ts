import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { TenantDb } from '../src/database/tenant-db.service.js';

/** Same server and credentials as .env, but pointed at the throwaway test database. */
function testUrl(envKey: 'DATABASE_URL' | 'DATABASE_MIGRATION_URL'): string {
  const base = process.env[envKey];
  const testDb = process.env.POSTGRES_TEST_DB;
  if (!base || !testDb) throw new Error(`${envKey} and POSTGRES_TEST_DB must be set in .env`);
  const url = new URL(base);
  url.pathname = `/${testDb}`;
  return url.toString();
}
const OWNER_URL = testUrl('DATABASE_MIGRATION_URL');
const APP_URL = testUrl('DATABASE_URL');

describe('tenant isolation (Postgres RLS)', () => {
  let owner: Sequelize; // schema owner / superuser: seeds data, bypasses RLS
  let app: Sequelize; // runtime role: subject to RLS
  let db: TenantDb;

  const ids = {
    userA: randomUUID(),
    userB: randomUUID(),
    tenantA: randomUUID(),
    tenantB: randomUUID(),
  };

  beforeAll(async () => {
    owner = new Sequelize(OWNER_URL, { dialect: 'postgres', logging: false });
    app = new Sequelize(APP_URL, { dialect: 'postgres', logging: false });
    db = new TenantDb(app);

    // Fresh schema + the real migration files.
    await owner.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    const dir = path.resolve(import.meta.dirname, '../src/database/migrations');
    for (const file of (await readdir(dir)).filter((f) => /\.(sql|js)$/.test(f)).sort()) {
      const full = path.join(dir, file);
      if (file.endsWith('.sql')) await owner.query(await readFile(full, 'utf8'));
      else {
        const mod = await import(pathToFileURL(full).href);
        await mod.up({ queryInterface: owner.getQueryInterface(), sequelize: owner });
      }
    }

    await owner.query(`
      INSERT INTO users (id, email, password_hash, full_name) VALUES
        ('${ids.userA}', 'user-a@test.invalid', 'x', 'User A'),
        ('${ids.userB}', 'user-b@test.invalid', 'x', 'User B');
      INSERT INTO tenants (id, name, slug) VALUES
        ('${ids.tenantA}', 'Tenant A', 'tenant-a'),
        ('${ids.tenantB}', 'Tenant B', 'tenant-b');
      INSERT INTO memberships (user_id, tenant_id, role) VALUES
        ('${ids.userA}', '${ids.tenantA}', 'owner'),
        ('${ids.userB}', '${ids.tenantB}', 'owner'),
        ('${ids.userA}', '${ids.tenantB}', 'viewer'); -- user A belongs to both tenants
    `);
  });

  afterAll(async () => {
    await app.close();
    await owner.close();
  });

  const memberships = (tx: any) =>
    app.query<{ user_id: string; tenant_id: string }>(
      'SELECT user_id, tenant_id FROM memberships',
      { type: QueryTypes.SELECT, transaction: tx },
    );

  it('shows only the current tenant rows', async () => {
    const rows = await db.run({ tenantId: ids.tenantA }, memberships);
    expect(rows.map((r) => r.tenant_id)).toEqual([ids.tenantA]);
  });

  it('fails closed: no context means no rows', async () => {
    expect(await db.run({}, memberships)).toHaveLength(0);
  });

  it('fails closed: a query outside TenantDb sees nothing', async () => {
    const rows = await app.query('SELECT * FROM memberships', { type: QueryTypes.SELECT });
    expect(rows).toHaveLength(0);
  });

  it('lets a user see their own memberships across tenants (login flow)', async () => {
    const rows = await db.run({ userId: ids.userA }, memberships);
    expect(rows.map((r) => r.tenant_id).sort()).toEqual([ids.tenantA, ids.tenantB].sort());
  });

  it('does not let a user-scoped context see other users', async () => {
    const rows = await db.run({ userId: ids.userB }, memberships);
    expect(rows.every((r) => r.user_id === ids.userB)).toBe(true);
  });

  it('blocks writing rows into another tenant', async () => {
    await expect(
      db.run({ tenantId: ids.tenantA }, (tx) =>
        app.query(
          `INSERT INTO memberships (user_id, tenant_id, role)
           VALUES ('${ids.userB}', '${ids.tenantB}', 'admin')`,
          { transaction: tx },
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it('does not leak context to the next transaction on the same pool', async () => {
    await db.run({ tenantId: ids.tenantA }, memberships);
    expect(await db.run({}, memberships)).toHaveLength(0);
  });

  it('allows pre-tenant audit inserts but never reads them back across tenants', async () => {
    await db.run({}, (tx) =>
      app.query(`INSERT INTO audit_logs (action) VALUES ('login.failed')`, { transaction: tx }),
    );
    const rows = await db.run({ tenantId: ids.tenantA }, (tx) =>
      app.query('SELECT * FROM audit_logs', { type: QueryTypes.SELECT, transaction: tx }),
    );
    expect(rows).toHaveLength(0);
  });

  it('keeps audit_logs append-only for the app role', async () => {
    await expect(
      db.run({ tenantId: ids.tenantA }, (tx) =>
        app.query(`UPDATE audit_logs SET action = 'x'`, { transaction: tx }),
      ),
    ).rejects.toThrow(/permission denied/i);
    await expect(
      db.run({ tenantId: ids.tenantA }, (tx) =>
        app.query(`DELETE FROM audit_logs`, { transaction: tx }),
      ),
    ).rejects.toThrow(/permission denied/i);
  });
});
