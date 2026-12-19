import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';
import type { PriceUnit } from './money.js';

/** RLS: tenant-scoped. No category means "every other category". */
@Table({ tableName: 'price_list_items', underscored: true, timestamps: false })
export class PriceListItem extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'version_id', type: DataType.UUID })
  versionId: string;

  @Column({ field: 'category_id', type: DataType.UUID })
  categoryId: string | null;

  @Column({ field: 'origin_country', type: DataType.CHAR(2) })
  originCountry: string | null;

  @Column({ field: 'destination_country', type: DataType.CHAR(2) })
  destinationCountry: string | null;

  @Column(DataType.TEXT)
  unit: PriceUnit;

  /** Minor units; pg returns bigint as a string. */
  @Column(DataType.BIGINT)
  amount: string | number;
}
