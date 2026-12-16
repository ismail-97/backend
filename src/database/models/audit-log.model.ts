import { Column, DataType, Model, PrimaryKey, Table, AutoIncrement } from 'sequelize-typescript';

/** RLS: readable only within the current tenant. Append-only: the app role has no UPDATE/DELETE. */
@Table({ tableName: 'audit_logs', underscored: true, updatedAt: false })
export class AuditLog extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT)
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string | null;

  @Column({ field: 'actor_user_id', type: DataType.UUID })
  actorUserId: string | null;

  @Column(DataType.TEXT)
  action: string;

  @Column({ field: 'target_type', type: DataType.TEXT })
  targetType: string | null;

  @Column({ field: 'target_id', type: DataType.TEXT })
  targetId: string | null;

  @Column(DataType.INET)
  ip: string | null;

  @Column({ field: 'user_agent', type: DataType.TEXT })
  userAgent: string | null;

  @Column(DataType.JSONB)
  metadata: Record<string, unknown>;
}
