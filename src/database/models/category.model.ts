import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Archived rows are kept; names are unique among active rows. */
@Table({ tableName: 'categories', underscored: true })
export class Category extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
