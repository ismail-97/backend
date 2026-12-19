import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import type { Env } from '../config/env.js';
import { MODELS } from './models/index.js';
import { TenantDb } from './tenant-db.service.js';

@Global()
@Module({
  imports: [
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        dialect: 'postgres' as const,
        uri: config.get('DATABASE_URL', { infer: true }),
        pool: {
          max: config.get('DB_POOL_MAX', { infer: true }),
          min: config.get('DB_POOL_MIN', { infer: true }),
          acquire: config.get('DB_POOL_ACQUIRE_TIMEOUT_MS', { infer: true }),
          idle: 10_000, // return unused connections so a quiet instance does not hold slots
        },
        dialectOptions: {
          // Sent to Postgres when each connection opens, so they bound every query and transaction.
          statement_timeout: config.get('DB_STATEMENT_TIMEOUT_MS', { infer: true }),
          idle_in_transaction_session_timeout: config.get('DB_IDLE_IN_TRANSACTION_TIMEOUT_MS', {
            infer: true,
          }),
          application_name: 'shiply-api',
        },
        models: MODELS,
        // Schema is owned by SQL migrations, never by Sequelize.
        synchronize: false,
        logging: false,
        define: { underscored: true, timestamps: true },
      }),
    }),
  ],
  providers: [TenantDb],
  exports: [TenantDb, SequelizeModule],
})
export class DatabaseModule {}
