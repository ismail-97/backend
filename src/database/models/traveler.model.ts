import { Column, DataType, HasMany, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { TravelerPhone } from './traveler-phone.model.js';

/** RLS: tenant-scoped. Archived rows are kept; names are unique among active rows. */
@Table({ tableName: 'travelers', underscored: true })
export class Traveler extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column({ field: 'id_note', type: DataType.TEXT })
  idNote: string | null;

  @Column(DataType.TEXT)
  notes: string | null;

  @HasMany(() => TravelerPhone)
  phones: TravelerPhone[];

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
