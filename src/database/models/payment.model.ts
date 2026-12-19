import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';
import type { ConfirmedRate } from './money.js';

/** RLS: tenant-scoped. Voided, never deleted. */
@Table({ tableName: 'payments', underscored: true, updatedAt: false })
export class Payment extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @Column({ field: 'invoice_id', type: DataType.UUID })
  invoiceId: string;

  @Column(DataType.BIGINT)
  amount: string | number;

  @Column(DataType.CHAR(3))
  currency: string;

  @Column({ field: 'invoice_amount', type: DataType.BIGINT })
  invoiceAmount: string | number;

  @Column({ field: 'base_amount', type: DataType.BIGINT })
  baseAmount: string | number;

  @Column({ field: 'base_currency', type: DataType.CHAR(3) })
  baseCurrency: string;

  @Column(DataType.JSONB)
  rates: ConfirmedRate[];

  @Column({ field: 'paid_on', type: DataType.DATEONLY })
  paidOn: string;

  @Column(DataType.TEXT)
  note: string | null;

  @Column({ field: 'created_by', type: DataType.UUID })
  createdBy: string;

  @Column({ field: 'voided_at', type: DataType.DATE })
  voidedAt: Date | null;

  @Column({ field: 'voided_by', type: DataType.UUID })
  voidedBy: string | null;

  @Column({ field: 'void_reason', type: DataType.TEXT })
  voidReason: string | null;

  declare createdAt: Date;
}
