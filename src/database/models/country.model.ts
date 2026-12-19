import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** Global reference data (no tenant), seeded by migration. Read-only for the app. */
@Table({ tableName: 'countries', underscored: true, timestamps: false })
export class Country extends Model {
  @PrimaryKey
  @Column({ type: DataType.CHAR(2) })
  code: string;

  @Column({ field: 'name_en', type: DataType.TEXT })
  nameEn: string;

  @Column({ field: 'name_ar', type: DataType.TEXT })
  nameAr: string;

  @Column({ field: 'name_tr', type: DataType.TEXT })
  nameTr: string;

  @Column({ field: 'default_currency', type: DataType.CHAR(3) })
  defaultCurrency: string | null;
}
