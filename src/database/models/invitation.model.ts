import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import type { InvitationRole } from './roles.js';
import { Tenant } from './tenant.model.js';
import { User } from './user.model.js';

/** RLS: tenant-scoped. Only a SHA-256 hash of the token is stored. */
@Table({ tableName: 'invitations', underscored: true, updatedAt: false })
export class Invitation extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @ForeignKey(() => Tenant)
  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.CITEXT)
  email: string;

  @Column(DataType.TEXT)
  role: InvitationRole;

  @Column({ field: 'customer_id', type: DataType.UUID })
  customerId: string | null;

  @Column({ field: 'token_hash', type: DataType.TEXT })
  tokenHash: string;

  @ForeignKey(() => User)
  @Column({ field: 'invited_by', type: DataType.UUID })
  invitedBy: string;

  @Column({ field: 'expires_at', type: DataType.DATE })
  expiresAt: Date;

  @Column({ field: 'accepted_at', type: DataType.DATE })
  acceptedAt: Date | null;

  @Column({ field: 'revoked_at', type: DataType.DATE })
  revokedAt: Date | null;

  @BelongsTo(() => User, 'invitedBy')
  inviter: User;
}
