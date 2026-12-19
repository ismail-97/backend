import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Archived rows are kept; names are unique among active rows. */
@Table({ tableName: 'baggage_types', underscored: true })
export class BaggageType extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column({ field: 'default_max_weight_kg', type: DataType.DECIMAL(6, 2) })
  defaultMaxWeightKg: string | null;

  @Column({ field: 'default_empty_weight_kg', type: DataType.DECIMAL(6, 2) })
  defaultEmptyWeightKg: string | null;

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
