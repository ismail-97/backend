import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import type { MembershipRole } from './roles.js';
import { Tenant } from './tenant.model.js';
import { User } from './user.model.js';

/** RLS: visible when tenant matches the request context, or when it is the caller's own membership. */
@Table({ tableName: 'memberships', underscored: true })
export class Membership extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.UUID })
  userId: string;

  @ForeignKey(() => Tenant)
  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  role: MembershipRole;

  @Column({ field: 'customer_id', type: DataType.UUID })
  customerId: string | null;

  @Column(DataType.TEXT)
  status: 'active' | 'suspended';

  @BelongsTo(() => User)
  user: User;

  @BelongsTo(() => Tenant)
  tenant: Tenant;
}
