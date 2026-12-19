import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. How far each person has read each shipment's chat. */
@Table({ tableName: 'shipment_read_state', underscored: true, timestamps: false })
export class ShipmentReadState extends Model {
  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @PrimaryKey
  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @PrimaryKey
  @Column({ field: 'user_id', type: DataType.UUID })
  userId: string;

  @Column({ field: 'last_read_at', type: DataType.DATE })
  lastReadAt: Date;
}
