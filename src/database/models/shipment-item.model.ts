import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import type { Relation } from './relation.js';
import { Category } from './category.model.js';
import { Shipment } from './shipment.model.js';

/** RLS: tenant-scoped. `weightKg` is the weight of the whole line. */
@Table({ tableName: 'shipment_items', underscored: true, timestamps: false })
export class ShipmentItem extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => Shipment)
  @Column({ field: 'shipment_id', type: DataType.UUID })
  shipmentId: string;

  @BelongsTo(() => Shipment)
  shipment: Relation<Shipment>;

  @ForeignKey(() => Category)
  @Column({ field: 'category_id', type: DataType.UUID })
  categoryId: string;

  @BelongsTo(() => Category)
  category: Relation<Category>;

  @Column(DataType.TEXT)
  description: string | null;

  @Column(DataType.INTEGER)
  quantity: number;

  /** pg returns numeric as a string. */
  @Column({ field: 'weight_kg', type: DataType.DECIMAL(8, 2) })
  weightKg: string | number;

  @Column(DataType.INTEGER)
  position: number;
}
