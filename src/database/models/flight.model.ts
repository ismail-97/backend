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
import { Airline } from './airline.model.js';

/** RLS: tenant-scoped. Times are airport wall-clock time, carried as UTC. */
@Table({ tableName: 'flights', underscored: true })
export class Flight extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @Column({ field: 'tenant_id', type: DataType.UUID })
  tenantId: string;

  @ForeignKey(() => Airline)
  @Column({ field: 'airline_id', type: DataType.UUID })
  airlineId: string;

  @BelongsTo(() => Airline)
  airline: Relation<Airline>;

  @Column({ field: 'flight_number', type: DataType.TEXT })
  flightNumber: string;

  @Column({ field: 'origin_country', type: DataType.CHAR(2) })
  originCountry: string;

  @Column({ field: 'origin_city', type: DataType.TEXT })
  originCity: string;

  @Column({ field: 'origin_airport', type: DataType.CHAR(3) })
  originAirport: string | null;

  @Column({ field: 'destination_country', type: DataType.CHAR(2) })
  destinationCountry: string;

  @Column({ field: 'destination_city', type: DataType.TEXT })
  destinationCity: string;

  @Column({ field: 'destination_airport', type: DataType.CHAR(3) })
  destinationAirport: string | null;

  @Column({ field: 'departs_at_local', type: DataType.DATE })
  departsAt: Date;

  @Column({ field: 'arrives_at_local', type: DataType.DATE })
  arrivesAt: Date;

  @Column(DataType.TEXT)
  notes: string | null;

  @Column({ field: 'archived_at', type: DataType.DATE })
  archivedAt: Date | null;
}
