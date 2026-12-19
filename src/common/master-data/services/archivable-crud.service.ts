import { HttpStatus } from '@nestjs/common';
import {
  Op,
  UniqueConstraintError,
  type Includeable,
  type Model,
  type ModelStatic,
  type Order,
  type Transaction,
  type WhereOptions,
} from 'sequelize';
import { AuditService } from '../../../audit/audit.service.js';
import type { Principal } from '../../../auth/auth.types.js';
import { TenantDb } from '../../../database/tenant-db.service.js';
import { ApiError, type ErrorCode } from '../../api-error.js';
import type { ClientMeta } from '../../client-meta.js';
import {
  paginate,
  searchWhere,
  type ListQuery,
  type Paginated,
  type SortMap,
} from '../../pagination/index.js';
import type { ArchivedFilter } from '../schemas/master.schemas.js';

export type ArchivableRow = Model & { id: string; archivedAt: Date | null };

export interface CrudConfig {
  /** Audit prefix and target type, e.g. `category` -> `category.created`. */
  entity: string;
  notFound: ErrorCode;
  searchColumns: readonly string[];
  sortMap: SortMap;
  fallbackOrder?: Order;
  /** Code for a unique-index clash. Defaults to NAME_TAKEN. */
  conflict?: ErrorCode;
}

export type ArchivableListQuery = ListQuery & { archived: ArchivedFilter };

/**
 * List, create, update and archive for a per-company table. Rows are never deleted. Subclasses supply the
 * view shape and may save related rows in `saveRelations` (inside the same transaction).
 */
export abstract class ArchivableCrudService<
  M extends ArchivableRow,
  V,
  C extends object,
  U extends object,
> {
  protected abstract readonly config: CrudConfig;

  constructor(
    protected readonly db: TenantDb,
    protected readonly audit: AuditService,
    protected readonly model: ModelStatic<M>,
  ) {}

  /** Turns rows into API views. Batched so subclasses can load related rows in one query. */
  protected abstract toViews(rows: M[], tx: Transaction): Promise<V[]>;

  /** Hook for related rows (phones, addresses). Runs after the row is written, same transaction. */
  protected saveRelations(_row: M, _dto: C | U, _tx: Transaction): Promise<void> {
    return Promise.resolve();
  }

  /** Extra list conditions for feature-specific query parameters. */
  protected listFilters(_query: ArchivableListQuery, _tx: Transaction): Promise<WhereOptions[]> {
    return Promise.resolve([]);
  }

  /** Joins needed by search or sort. */
  protected listInclude(): Includeable[] {
    return [];
  }

  /** Rules that need the database or the current row. Runs inside the write transaction. */
  protected beforeSave(
    _actor: Principal,
    _row: M | null,
    _dto: C | U,
    _tx: Transaction,
  ): Promise<void> {
    return Promise.resolve();
  }

  list(actor: Principal, query: ArchivableListQuery): Promise<Paginated<V>> {
    return this.db.run(this.scope(actor), async (tx) => {
      const filters: WhereOptions[] = [{ tenantId: actor.tenantId }];
      if (query.archived === 'active') filters.push({ archivedAt: null });
      if (query.archived === 'archived') filters.push({ archivedAt: { [Op.ne]: null } });
      const search = searchWhere(this.config.searchColumns, query.q);
      if (search) filters.push(search);
      filters.push(...(await this.listFilters(query, tx)));

      const page = await paginate(this.model, query, {
        where: { [Op.and]: filters },
        include: this.listInclude(),
        sortMap: this.config.sortMap,
        fallbackOrder: this.config.fallbackOrder ?? [['name', 'ASC']],
        transaction: tx,
      });
      return { items: await this.toViews(page.items, tx), meta: page.meta };
    });
  }

  get(actor: Principal, id: string): Promise<V> {
    return this.db.run(this.scope(actor), async (tx) => {
      const row = await this.mustFind(actor, id, tx);
      return (await this.toViews([row], tx))[0];
    });
  }

  async create(actor: Principal, dto: C, meta: ClientMeta): Promise<V> {
    const { view, id } = await this.writing(async () =>
      this.db.run(this.scope(actor), async (tx) => {
        await this.beforeSave(actor, null, dto, tx);
        const row = await this.model.create({ ...dto, tenantId: actor.tenantId } as never, {
          transaction: tx,
        });
        await this.saveRelations(row, dto, tx);
        return { id: row.id, view: (await this.toViews([row], tx))[0] };
      }),
    );
    await this.record(actor, 'created', id, { fields: Object.keys(dto) }, meta);
    return view;
  }

  async update(actor: Principal, id: string, dto: U, meta: ClientMeta): Promise<V> {
    const view = await this.writing(async () =>
      this.db.run(this.scope(actor), async (tx) => {
        const row = await this.mustFind(actor, id, tx);
        await this.beforeSave(actor, row, dto, tx);
        await row.update(dto as never, { transaction: tx });
        await this.saveRelations(row, dto, tx);
        return (await this.toViews([row], tx))[0];
      }),
    );
    await this.record(actor, 'updated', id, { fields: Object.keys(dto) }, meta);
    return view;
  }

  async setArchived(actor: Principal, id: string, archived: boolean, meta: ClientMeta): Promise<V> {
    const view = await this.writing(async () =>
      this.db.run(this.scope(actor), async (tx) => {
        const row = await this.mustFind(actor, id, tx);
        await row.update({ archivedAt: archived ? new Date() : null } as never, {
          transaction: tx,
        });
        return (await this.toViews([row], tx))[0];
      }),
    );
    await this.record(actor, archived ? 'archived' : 'unarchived', id, {}, meta);
    return view;
  }

  protected scope(actor: Principal) {
    return { tenantId: actor.tenantId, userId: actor.userId };
  }

  protected async mustFind(actor: Principal, id: string, tx: Transaction): Promise<M> {
    const row = await this.model.findOne({
      where: { id, tenantId: actor.tenantId } as unknown as WhereOptions<M>,
      transaction: tx,
    });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, this.config.notFound);
    return row;
  }

  /** A clash with another active row becomes a clean 409 instead of a 500. */
  private async writing<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (err) {
      if (err instanceof UniqueConstraintError)
        throw new ApiError(HttpStatus.CONFLICT, this.config.conflict ?? 'NAME_TAKEN');
      throw err;
    }
  }

  private record(
    actor: Principal,
    verb: string,
    id: string,
    metadata: Record<string, unknown>,
    meta: ClientMeta,
  ) {
    return this.audit.record({
      action: `${this.config.entity}.${verb}`,
      tenantId: actor.tenantId,
      actorUserId: actor.userId,
      targetType: this.config.entity,
      targetId: id,
      metadata,
      meta,
    });
  }
}
