import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { RedisModule } from './redis/redis.module.js';
import { PermissionsModule } from './common/permissions/permissions.module.js';
import { validateEnv, type Env } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health/health.controller.js';
import { MaintenanceModule } from './maintenance/maintenance.module.js';
import { MailModule } from './mail/mail.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { AirlinesModule } from './airlines/airlines.module.js';
import { BaggageTypesModule } from './baggage-types/baggage-types.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { CountriesModule } from './countries/countries.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { TravelersModule } from './travelers/travelers.module.js';
import { TeamModule } from './team/team.module.js';

const MINUTE = 60_000;

function bodyEmail(req: Record<string, any>): string | null {
  const email: unknown = req.body?.email;
  return typeof email === 'string' && email.length > 0 ? email.trim().toLowerCase() : null;
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Auth guard is global: every route needs sign-in unless marked @Public().
    // Providers/stores for sessions & refresh tokens are NOT used: we verify our own JWTs (JwtAuthProvider)
    // and keep refresh tokens in Postgres (TokensService).
    AuthenticationModule.forRoot({}),
    // Deny by default: a route with no @Can(), @Can.Anyone() or @Public() answers 403. Must come after authentication.
    AuthorizationModule.forRoot(),
    PermissionsModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        skipIf: () => !config.get('RATE_LIMIT_ENABLED', { infer: true }),
        throttlers: [
          // Per client IP.
          { name: 'default', ttl: MINUTE, limit: 120 },
          // Per account (email in the body), regardless of IP: stops distributed password guessing.
          // Trade-off: someone can burn a victim's budget and briefly block their sign-in (15 min).
          {
            name: 'account',
            ttl: 15 * MINUTE,
            limit: 10,
            getTracker: (req) => `account:${bodyEmail(req)}`,
            skipIf: (ctx) => bodyEmail(ctx.switchToHttp().getRequest()) === null,
          },
        ],
      }),
    }),
    DatabaseModule,
    RedisModule,
    AuditModule,
    MailModule,
    MaintenanceModule,
    AuthModule,
    TeamModule,
    AirlinesModule,
    BaggageTypesModule,
    CategoriesModule,
    CountriesModule,
    CustomersModule,
    TravelersModule,
    SettingsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
