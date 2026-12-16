import { AuditLog } from './audit-log.model.js';
import { AuthToken } from './auth-token.model.js';
import { Invitation } from './invitation.model.js';
import { Membership } from './membership.model.js';
import { RefreshToken } from './refresh-token.model.js';
import { Tenant } from './tenant.model.js';
import { User } from './user.model.js';

export * from './roles.js';
export { AuditLog, AuthToken, Invitation, Membership, RefreshToken, Tenant, User };

/** Single registry: DatabaseModule registers these, feature modules use forFeature() with a subset. */
export const MODELS = [User, Tenant, Membership, Invitation, RefreshToken, AuthToken, AuditLog];
