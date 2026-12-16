import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import type { Transaction } from 'sequelize';

export interface DbContext {
  /** Tenant whose rows are visible. Omit for pre-tenant flows (signup, login). */
  tenantId?: string;
  /** Lets a user see their own memberships across tenants (login, tenant picker). */
  userId?: string;
}

/**
 * Runs work inside a transaction with the Postgres RLS context set.
 *
 * `set_config(..., true)` is transaction-local, so the context cannot leak to another
 * request that reuses the pooled connection. Always pass the received `tx` to model calls
 * (`{ transaction: tx }`). A query made without it runs outside the context, and RLS then
 * returns no rows for tenant-scoped tables (fails closed).
 */
@Injectable()
export class TenantDb {
  constructor(private readonly sequelize: Sequelize) {}

  run<T>(ctx: DbContext, work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.sequelize.transaction(async (tx) => {
      await this.sequelize.query(
        `SELECT set_config('app.tenant_id', :tenantId, true),
                set_config('app.user_id',   :userId,   true)`,
        {
          replacements: { tenantId: ctx.tenantId ?? '', userId: ctx.userId ?? '' },
          transaction: tx,
        },
      );
      return work(tx);
    });
  }
}
