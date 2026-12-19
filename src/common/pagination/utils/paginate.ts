import {
  Op,
  col,
  type FindAndCountOptions,
  type Model,
  type ModelStatic,
  type Order,
  type WhereOptions,
} from 'sequelize';
import type { ListQuery, Paginated } from '../types/pagination.types.js';

/** Public sort key -> column. Use `Sequelize.col('user.full_name')` for a joined column. */
export type SortMap = Record<string, string | ReturnType<typeof col>>;

/** Escapes `%`, `_` and `\` so user input is matched literally by LIKE. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Case-insensitive "contains" search over several columns; undefined when there is no search term. */
export function searchWhere(
  columns: readonly string[],
  q: string | undefined,
): WhereOptions | undefined {
  if (!q) return undefined;
  const pattern = `%${escapeLike(q)}%`;
  return { [Op.or]: columns.map((c) => ({ [c]: { [Op.iLike]: pattern } })) };
}

/**
 * Stable ordering: the requested column first, then `id` as a tiebreaker, so rows never repeat or vanish
 * between pages when many share the same value.
 */
export function buildOrder(
  query: Pick<ListQuery, 'sort' | 'order'>,
  sortMap: SortMap,
  fallback: Order = [['createdAt', 'DESC']],
): Order {
  const column = query.sort ? sortMap[query.sort] : undefined;
  const direction = query.order.toUpperCase() as 'ASC' | 'DESC';
  return column
    ? [
        [column, direction],
        ['id', 'ASC'],
      ]
    : [...(fallback as any[]), ['id', 'ASC']];
}

/** Runs a bounded, counted query and shapes the result. Never returns more than `query.limit` rows. */
export async function paginate<M extends Model>(
  model: ModelStatic<M>,
  query: ListQuery,
  options: Omit<FindAndCountOptions<M>, 'limit' | 'offset'> & {
    sortMap?: SortMap;
    fallbackOrder?: Order;
  },
): Promise<Paginated<M>> {
  const { sortMap = {}, fallbackOrder, ...find } = options;
  const { rows, count } = await model.findAndCountAll({
    ...find,
    order: buildOrder(query, sortMap, fallbackOrder),
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    distinct: true,
  } as FindAndCountOptions<M>);
  const total = typeof count === 'number' ? count : (count as unknown[]).length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  return {
    items: rows,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasMore: query.page < totalPages,
    },
  };
}
