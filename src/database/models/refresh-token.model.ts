import { Column, DataType, ForeignKey, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { Tenant } from './tenant.model.js';
import { User } from './user.model.js';

/** Global table (no RLS): looked up by hash before the tenant is known. Only the hash is stored. */
@Table({ tableName: 'refresh_tokens', underscored: true, updatedAt: false })
export class RefreshToken extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.UUID })
  userId: string;

  @ForeignKey(() => Tenant)
  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  /** All tokens descended from one login share a family; reuse of a rotated token revokes the family. */
  @Column({ field: 'family_id', type: DataType.UUID })
  familyId: string;

  @Column({ field: 'token_hash', type: DataType.TEXT })
  tokenHash: string;

  @Column({ field: 'expires_at', type: DataType.DATE })
  expiresAt: Date;

  @Column({ field: 'revoked_at', type: DataType.DATE })
  revokedAt: Date | null;

  @Column({ field: 'replaced_by', type: DataType.UUID })
  replacedBy: string | null;

  @Column(DataType.INET)
  ip: string | null;

  @Column({ field: 'user_agent', type: DataType.TEXT })
  userAgent: string | null;
}
