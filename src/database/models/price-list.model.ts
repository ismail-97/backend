import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. The currency is fixed once created. */
@Table({ tableName: 'price_lists', underscored: true })
export class PriceList extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column(DataType.CHAR(3))
  currency: string;

  @Column({ field: 'is_default', type: DataType.BOOLEAN, defaultValue: false })
  isDefault: boolean;

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;

  declare createdAt: Date;
}
