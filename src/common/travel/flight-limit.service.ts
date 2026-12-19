import { HttpStatus, Injectable } from '@nestjs/common';
import { QueryTypes, type Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ApiError } from '../api-error.js';

/**
 * A customer has at most one live shipment per flight. The flight is reached through the leg, so no
 * index can say this; instead writers take a per-flight lock, held until commit, before checking.
 */
@Injectable()
export class FlightLimitService {
  constructor(private readonly sequelize: Sequelize) {}

  /** Before putting a shipment on this leg for this customer. */
  async assertCustomerFree(
    legId: string,
    customerId: string,
    exceptShipmentId: string | null,
    tx: Transaction,
  ): Promise<void> {
    const [leg] = await this.sequelize.query<{ flight: string }>(
      'SELECT flight_id AS flight FROM ticket_legs WHERE id = :legId',
      { replacements: { legId }, type: QueryTypes.SELECT, transaction: tx },
    );
    await this.lock(leg.flight, tx);
    const taken = await this.sequelize.query(
      `SELECT 1
         FROM shipments s
         JOIN ticket_legs l ON l.id = s.ticket_leg_id
        WHERE l.flight_id = :flightId AND s.customer_id = :customerId
          AND s.archived_at IS NULL AND s.id IS DISTINCT FROM :except
        LIMIT 1`,
      {
        replacements: { flightId: leg.flight, customerId, except: exceptShipmentId },
        type: QueryTypes.SELECT,
        transaction: tx,
      },
    );
    if (taken.length) this.refuse();
  }

  /** After legs changed flight, which moves their shipments with them. */
  async assertNoDoubles(flightIds: readonly string[], tx: Transaction): Promise<void> {
    if (flightIds.length === 0) return;
    // A fixed order keeps two writers from deadlocking.
    for (const id of [...flightIds].sort()) await this.lock(id, tx);
    const doubles = await this.sequelize.query(
      `SELECT 1
         FROM shipments s
         JOIN ticket_legs l ON l.id = s.ticket_leg_id
        WHERE l.flight_id IN (:flightIds) AND s.archived_at IS NULL
        GROUP BY l.flight_id, s.customer_id
       HAVING count(*) > 1
        LIMIT 1`,
      { replacements: { flightIds: [...flightIds] }, type: QueryTypes.SELECT, transaction: tx },
    );
    if (doubles.length) this.refuse();
  }

  private async lock(flightId: string, tx: Transaction): Promise<void> {
    await this.sequelize.query('SELECT pg_advisory_xact_lock(hashtext(:key))', {
      replacements: { key: `shipment-flight:${flightId}` },
      type: QueryTypes.SELECT,
      transaction: tx,
    });
  }

  private refuse(): never {
    throw new ApiError(HttpStatus.CONFLICT, 'CUSTOMER_ALREADY_ON_FLIGHT');
  }
}
