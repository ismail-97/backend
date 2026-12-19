import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. The price of a shipment as it was at its first payment. */
@Table({ tableName: 'invoices', underscored: true, updatedAt: false })
export class Invoice extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.INTEGER)
  number: number;

  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @Column(DataType.CHAR(3))
  currency: string;

  @Column(DataType.BIGINT)
  total: string | number;

  @Column({ field: 'created_by', type: DataType.UUID })
  createdBy: string;

  @Column({ field: 'voided_at', type: DataType.DATE })
  voidedAt: Date | null;

  declare createdAt: Date;
}
