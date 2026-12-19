import { Injectable, type ExecutionContext } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import { Membership, Tenant, User } from '../database/models/index.js';
import { TenantDb } from '../database/tenant-db.service.js';
import type { Principal } from './auth.types.js';
import { TokensService } from './tokens.service.js';

/**
 * Bearer-token authentication. The token only says WHO and WHICH TENANT; the role and the account/membership
 * status are loaded from the database on every request, so suspending a user or changing a role is immediate.
 */
@Injectable()
export class JwtAuthProvider extends AuthenticationProvider<Principal> {
  constructor(
    registry: AuthenticationRegistry,
    private readonly tokens: TokensService,
    private readonly db: TenantDb,
    @InjectModel(Membership) private readonly memberships: typeof Membership,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const header = this.header(context, 'authorization');
    if (!header?.startsWith('Bearer ')) return null; // no credentials: the guard answers 401

    const claims = await this.tokens.verifyAccess(header.slice(7));
    if (!claims) throw new AuthenticationError('Invalid or expired token');

    const membership = await this.db.run({ tenantId: claims.tid, userId: claims.sub }, (tx) =>
      this.memberships.findOne({
        where: { userId: claims.sub, tenantId: claims.tid, status: 'active' },
        include: [User, Tenant],
        transaction: tx,
      }),
    );
    if (!membership || membership.user.status !== 'active')
      throw new AuthenticationError('Invalid or expired token');

    return {
      user: {
        userId: membership.user.id,
        email: membership.user.email,
        fullName: membership.user.fullName,
        locale: membership.user.locale,
        tenantId: membership.tenantId,
        tenantName: membership.tenant.name,
        role: membership.role,
        customerId: membership.customerId,
        sessionId: claims.sid,
      },
    };
  }

  challenge() {
    return 'Bearer';
  }
}
