import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import type { Relation } from './relation.js';
import type { ShipmentStatus } from './shipment-status.js';
import { User } from './user.model.js';

/** RLS: tenant-scoped, append-only. */
@Table({ tableName: 'shipment_status_history', underscored: true, timestamps: false })
export class ShipmentStatusHistory extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @Column({ field: 'from_status', type: DataType.TEXT })
  fromStatus: ShipmentStatus | null;

  @Column({ field: 'to_status', type: DataType.TEXT })
  toStatus: ShipmentStatus;

  @ForeignKey(() => User)
  @Column({ field: 'changed_by', type: DataType.UUID })
  changedBy: string;

  @BelongsTo(() => User)
  user: Relation<User>;

  /** Set by the database. */
  @Column({ field: 'changed_at', type: DataType.DATE })
  changedAt: Date;
}
