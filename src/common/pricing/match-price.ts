import type { PriceUnit } from '../../database/models/index.js';

export interface Route {
  origin: string;
  destination: string;
}

export interface Price {
  categoryId: string | null;
  originCountry: string | null;
  destinationCountry: string | null;
  unit: PriceUnit;
  amount: string | number;
}

/**
 * The first list with a matching price wins. Within a list: the category on this route, the
 * category anywhere, then the catch-all in the same order.
 */
export function matchPrice<P extends Price>(
  books: readonly (readonly P[])[],
  categoryId: string,
  route: Route,
): P | undefined {
  const onRoute = (p: Price) =>
    p.originCountry === route.origin && p.destinationCountry === route.destination;
  const anywhere = (p: Price) => p.originCountry === null;
  for (const book of books) {
    const found = [categoryId, null]
      .flatMap((category) => {
        const own = book.filter((p) => p.categoryId === category);
        return [own.find(onRoute), own.find(anywhere)];
      })
      .find((p) => p !== undefined);
    if (found) return found;
  }
  return undefined;
}
