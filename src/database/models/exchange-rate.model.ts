import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** RLS: tenant-scoped. Rates people confirmed, offered again as a suggestion. */
@Table({ tableName: 'exchange_rates', underscored: true, updatedAt: false })
export class ExchangeRate extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'from_currency', type: DataType.CHAR(3) })
  fromCurrency: string;

  @Column({ field: 'to_currency', type: DataType.CHAR(3) })
  toCurrency: string;

  @Column(DataType.DECIMAL(18, 8))
  rate: string | number;

  @Column({ field: 'created_by', type: DataType.UUID })
  createdBy: string;

  declare createdAt: Date;
}
