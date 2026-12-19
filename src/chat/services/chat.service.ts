import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { QueryTypes, type Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import type { Principal } from '../../auth/auth.types.js';
import { ApiError } from '../../common/api-error.js';
import { paginate } from '../../common/pagination/index.js';
import { Shipment, ShipmentMessage, ShipmentReadState, User } from '../../database/models/index.js';
import { TenantDb } from '../../database/tenant-db.service.js';
import { RealtimeBus } from '../../realtime/realtime-bus.service.js';
import type { ListMessagesQuery } from '../schemas/chat.schemas.js';
import type { MessagePage, MessageView } from '../types/chat.types.js';

/** The staff's internal conversation about a shipment. Customers never reach this. */
@Injectable()
export class ChatService {
  constructor(
    private readonly db: TenantDb,
    private readonly sequelize: Sequelize,
    private readonly bus: RealtimeBus,
    @InjectModel(ShipmentMessage) private readonly messages: typeof ShipmentMessage,
    @InjectModel(ShipmentReadState) private readonly reads: typeof ShipmentReadState,
    @InjectModel(Shipment) private readonly shipments: typeof Shipment,
    @InjectModel(User) private readonly users: typeof User,
  ) {}

  list(actor: Principal, shipmentId: string, query: ListMessagesQuery): Promise<MessagePage> {
    return this.run(actor, async (tx) => {
      await this.assertShipment(actor, shipmentId, tx);
      const page = await paginate(this.messages, query, {
        where: { tenantId: actor.tenantId, shipmentId },
        sortMap: { created: 'createdAt' },
        transaction: tx,
      });
      const reads = await this.reads.findAll({ where: { shipmentId }, transaction: tx });
      const names = await this.names(
        [...page.items.map((m) => m.authorId), ...reads.map((r) => r.userId)],
        tx,
      );
      return {
        items: page.items.map((m) => this.view(m, names.get(m.authorId)!)),
        meta: page.meta,
        reads: reads.map((r) => ({
          userId: r.userId,
          name: names.get(r.userId)!,
          lastReadAt: r.lastReadAt,
        })),
      };
    });
  }

  /** Writing in a chat also counts as having read it. */
  async post(actor: Principal, shipmentId: string, body: string): Promise<MessageView> {
    const message = await this.run(actor, async (tx) => {
      await this.assertShipment(actor, shipmentId, tx);
      const row = await this.messages.create(
        { tenantId: actor.tenantId, shipmentId, authorId: actor.userId, body },
        { transaction: tx },
      );
      await this.touch(actor, shipmentId, tx);
      return this.view(row, actor.fullName);
    });
    await this.bus.emit(actor.tenantId, 'message:new', message);
    return message;
  }

  async markRead(actor: Principal, shipmentId: string): Promise<void> {
    const at = await this.run(actor, async (tx) => {
      await this.assertShipment(actor, shipmentId, tx);
      return this.touch(actor, shipmentId, tx);
    });
    const data = { shipmentId, userId: actor.userId, name: actor.fullName, lastReadAt: at };
    await this.bus.emit(actor.tenantId, 'message:read', data, shipmentId);
  }

  /** Messages from others that the caller has not read, per shipment. Zeroes are left out. */
  unread(actor: Principal, ids: string[]): Promise<Record<string, number>> {
    return this.run(actor, async (tx) => {
      const rows = await this.sequelize.query<{ id: string; unread: number }>(
        `SELECT m.shipment_id AS id, count(*)::int AS unread
         FROM shipment_messages m
         LEFT JOIN shipment_read_state r
           ON r.shipment_id = m.shipment_id AND r.user_id = :userId
         WHERE m.tenant_id = :tenantId AND m.shipment_id IN (:ids) AND m.author_id <> :userId
           AND (r.last_read_at IS NULL OR m.created_at > r.last_read_at)
         GROUP BY m.shipment_id`,
        {
          replacements: { tenantId: actor.tenantId, userId: actor.userId, ids },
          type: QueryTypes.SELECT,
          transaction: tx,
        },
      );
      return Object.fromEntries(rows.map((r) => [r.id, r.unread]));
    });
  }

  /** The database clock, so it compares exactly with message times. */
  private async touch(actor: Principal, shipmentId: string, tx: Transaction): Promise<Date> {
    const [row] = await this.sequelize.query<{ at: Date }>(
      `INSERT INTO shipment_read_state (tenant_id, shipment_id, user_id, last_read_at)
       VALUES (:tenantId, :shipmentId, :userId, clock_timestamp())
       ON CONFLICT (shipment_id, user_id) DO UPDATE SET last_read_at = EXCLUDED.last_read_at
       RETURNING last_read_at AS at`,
      {
        replacements: { tenantId: actor.tenantId, shipmentId, userId: actor.userId },
        type: QueryTypes.SELECT,
        transaction: tx,
      },
    );
    return row.at;
  }

  private async assertShipment(actor: Principal, id: string, tx: Transaction): Promise<void> {
    const found = await this.shipments.findOne({
      where: { id, tenantId: actor.tenantId },
      attributes: ['id'],
      transaction: tx,
    });
    if (!found) throw new ApiError(HttpStatus.NOT_FOUND, 'SHIPMENT_NOT_FOUND');
  }

  private async names(ids: string[], tx: Transaction): Promise<Map<string, string>> {
    const users = await this.users.findAll({
      where: { id: [...new Set(ids)] },
      attributes: ['id', 'fullName'],
      transaction: tx,
    });
    return new Map(users.map((u) => [u.id, u.fullName]));
  }

  private view(row: ShipmentMessage, name: string): MessageView {
    return {
      id: row.id,
      shipmentId: row.shipmentId,
      body: row.body,
      author: { id: row.authorId, name },
      createdAt: row.createdAt,
    };
  }

  private run<T>(actor: Principal, work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.run({ tenantId: actor.tenantId, userId: actor.userId }, work);
  }
}
