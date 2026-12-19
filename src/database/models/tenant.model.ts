import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

@Table({ tableName: 'tenants', underscored: true })
export class Tenant extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column(DataType.TEXT)
  name: string;

  @Column(DataType.CITEXT)
  slug: string;

  @Column(DataType.TEXT)
  plan: string;

  @Column({ field: 'base_currency', type: DataType.TEXT })
  baseCurrency: string;
}
