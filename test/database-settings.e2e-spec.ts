import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { closeAll, resetDatabase, useTestEnv } from './helpers.js';

useTestEnv({
  DB_POOL_MAX: '7',
  DB_STATEMENT_TIMEOUT_MS: '1500',
  DB_IDLE_IN_TRANSACTION_TIMEOUT_MS: '2500',
});

describe('database connection settings (e2e)', () => {
  let app: INestApplication;
  let owner: Sequelize;
  let db: Sequelize;

  beforeAll(async () => {
    owner = await resetDatabase();
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    db = app.get(Sequelize);
  });

  afterAll(() => closeAll(app, owner));

  it('applies the pool size from the environment', () => {
    expect(db.options.pool?.max).toBe(7);
  });

  it('opens connections with the configured timeouts', async () => {
    const [row] = await db.query<{ st: string; idle: string; app: string }>(
      `SELECT current_setting('statement_timeout') AS st,
              current_setting('idle_in_transaction_session_timeout') AS idle,
              current_setting('application_name') AS app`,
      { type: QueryTypes.SELECT },
    );
    expect(row).toEqual({ st: '1500ms', idle: '2500ms', app: 'shiply-api' });
  });

  it('cancels a statement that runs past the limit', async () => {
    await expect(db.query('SELECT pg_sleep(3)')).rejects.toThrow(/statement timeout/);
  });

  it('terminates a transaction left idle past the limit', async () => {
    const tx = await db.transaction();
    await db.query('SELECT 1', { transaction: tx });
    await new Promise((r) => setTimeout(r, 3200));
    await expect(db.query('SELECT 1', { transaction: tx })).rejects.toThrow();
    await tx.rollback().catch(() => undefined);
  });
});
