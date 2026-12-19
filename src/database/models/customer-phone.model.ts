import { Column, DataType, ForeignKey, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { Customer } from './customer.model.js';

/** RLS: tenant-scoped. At most one default per customer (partial unique index). */
@Table({ tableName: 'customer_phones', underscored: true, updatedAt: false })
export class CustomerPhone extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => Customer)
  @Column({ field: 'customer_id', type: DataType.UUID })
  customerId: string;

  @Column(DataType.TEXT)
  number: string;

  @Column(DataType.TEXT)
  label: string | null;

  @Column({ field: 'is_whatsapp', type: DataType.BOOLEAN })
  isWhatsapp: boolean;

  @Column({ field: 'is_default', type: DataType.BOOLEAN })
  isDefault: boolean;
}
