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
import { BaggageType } from './baggage-type.model.js';
import { TicketLeg } from './ticket-leg.model.js';

/** RLS: tenant-scoped. Allowance in pieces for one bag type on one leg. */
@Table({ tableName: 'ticket_leg_baggage', underscored: true, updatedAt: false })
export class TicketLegBaggage extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => TicketLeg)
  @Column({ field: 'ticket_leg_id', type: DataType.UUID })
  ticketLegId: string;

  @ForeignKey(() => BaggageType)
  @Column({ field: 'baggage_type_id', type: DataType.UUID })
  baggageTypeId: string;

  @BelongsTo(() => BaggageType)
  baggageType: Relation<BaggageType>;

  @Column({ field: 'pieces_total', type: DataType.INTEGER })
  piecesTotal: number;

  @Column({ field: 'pieces_mine', type: DataType.INTEGER })
  piecesMine: number;

  @Column({ field: 'max_weight_kg', type: DataType.DECIMAL(6, 2) })
  maxWeightKg: string | number;

  @Column({ field: 'empty_weight_kg', type: DataType.DECIMAL(6, 2) })
  emptyWeightKg: string | number;
}
