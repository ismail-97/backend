import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Archived rows are kept; names are unique among active rows. */
@Table({ tableName: 'airlines', underscored: true })
export class Airline extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column({ field: 'iata_code', type: DataType.TEXT })
  iataCode: string | null;

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
