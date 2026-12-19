import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import type { Relation } from './relation.js';
import { Flight } from './flight.model.js';
import { TicketLegBaggage } from './ticket-leg-baggage.model.js';
import { Ticket } from './ticket.model.js';

/** RLS: tenant-scoped. Shipments will ride on a leg, so updates keep leg ids stable. */
@Table({ tableName: 'ticket_legs', underscored: true, updatedAt: false })
export class TicketLeg extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => Ticket)
  @Column({ field: 'ticket_id', type: DataType.UUID })
  ticketId: string;

  @BelongsTo(() => Ticket)
  ticket: Relation<Ticket>;

  @ForeignKey(() => Flight)
  @Column({ field: 'flight_id', type: DataType.UUID })
  flightId: string;

  @BelongsTo(() => Flight)
  flight: Relation<Flight>;

  @HasMany(() => TicketLegBaggage)
  baggage: TicketLegBaggage[];
}
