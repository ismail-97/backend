import { Column, DataType, ForeignKey, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { Traveler } from './traveler.model.js';

/** RLS: tenant-scoped. At most one default per traveler (partial unique index). */
@Table({ tableName: 'traveler_phones', underscored: true, updatedAt: false })
export class TravelerPhone extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => Traveler)
  @Column({ field: 'traveler_id', type: DataType.UUID })
  travelerId: string;

  @Column(DataType.TEXT)
  number: string;

  @Column(DataType.TEXT)
  label: string | null;

  @Column({ field: 'is_whatsapp', type: DataType.BOOLEAN })
  isWhatsapp: boolean;

  @Column({ field: 'is_default', type: DataType.BOOLEAN })
  isDefault: boolean;
}
