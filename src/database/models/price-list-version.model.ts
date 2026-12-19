import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Never changed after creation. */
@Table({ tableName: 'price_list_versions', underscored: true, updatedAt: false })
export class PriceListVersion extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'price_list_id', type: DataType.UUID })
  priceListId: string;

  @Column({ field: 'effective_from', type: DataType.DATEONLY })
  effectiveFrom: string;

  @Column({ field: 'created_by', type: DataType.UUID })
  createdBy: string;

  declare createdAt: Date;
}
