import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Append-only. */
@Table({ tableName: 'shipment_messages', underscored: true, updatedAt: false })
export class ShipmentMessage extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @Column({ field: 'author_id', type: DataType.UUID })
  authorId: string;

  @Column(DataType.TEXT)
  body: string;

  declare createdAt: Date;
}
