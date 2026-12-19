import { Column, DataType, HasMany, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { CustomerPhone } from './customer-phone.model.js';
import { CustomerAddress } from './customer-address.model.js';

/** RLS: tenant-scoped. Archived rows are kept; names are unique among active rows. */
@Table({ tableName: 'customers', underscored: true })
export class Customer extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column(DataType.TEXT)
  name: string;

  @Column(DataType.TEXT)
  notes: string | null;

  @Column({ field: 'price_list_id', type: DataType.UUID })
  priceListId: string | null;

  @HasMany(() => CustomerPhone)
  phones: CustomerPhone[];

  @HasMany(() => CustomerAddress)
  addresses: CustomerAddress[];

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
