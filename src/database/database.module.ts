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
